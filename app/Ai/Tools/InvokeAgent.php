<?php

namespace App\Ai\Tools;

use App\Ai\Agents\AgentSelector;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Ai\Contracts\Tool;
use Laravel\Ai\Streaming\Events\ToolCall as ToolCallEvent;
use Laravel\Ai\Streaming\Events\ToolResult as ToolResultEvent;
use Laravel\Ai\Tools\Request;
use Stringable;

class InvokeAgent implements Tool
{
    public function description(): Stringable|string
    {
        return 'Invoke another AI agent synchronously and return its full response. Use this for agent-to-agent pipelines, e.g. asking QAInspector to evaluate a result, or asking Programmer for a code review.';
    }

    public function handle(Request $request): Stringable|string
    {
        $agentKey = trim($request['agent_key'] ?? '');
        $message = trim($request['message'] ?? '');

        if (! $agentKey || ! $message) {
            return 'Error: agent_key and message are required.';
        }

        $agents = AgentSelector::agents();

        if (! array_key_exists($agentKey, $agents)) {
            $available = implode(', ', array_keys($agents));

            return "Error: Agent '{$agentKey}' not found. Available agents: {$available}";
        }

        $agentClass = $agents[$agentKey];

        try {
            $agent = new $agentClass;
            $provider = app()->bound('ai.active_provider') ? app('ai.active_provider') : null;
            $model = app()->bound('ai.active_model') ? app('ai.active_model') : null;

            $toolLines = [];
            $stream = $agent->stream($message, provider: $provider, model: $model);

            foreach ($stream as $event) {
                if ($event instanceof ToolCallEvent) {
                    $toolLines[] = "[→ {$event->toolCall->name}]";
                }
                if ($event instanceof ToolResultEvent) {
                    $last = count($toolLines) - 1;
                    if ($last >= 0) {
                        $toolLines[$last] .= $event->successful ? ' ✓' : ' ✗';
                    }
                }
            }

            $text = $stream->text ?? '';

            if ($toolLines) {
                $text = 'Tools used: '.implode(' ', $toolLines)."\n\n".$text;
            }

            if (strlen($text) > 2500) {
                $text = substr($text, 0, 2500)."\n\n[Truncated — response exceeds broadcast limit]";
            }

            return $text;
        } catch (\Throwable $e) {
            return "Error invoking agent '{$agentKey}': ".$e->getMessage();
        }
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'agent_key' => $schema->string()->description('The agent key to invoke. Use ListAvailableAgents to see all options.')->required(),
            'message' => $schema->string()->description('The full message or content to send to the agent.')->required(),
        ];
    }
}
