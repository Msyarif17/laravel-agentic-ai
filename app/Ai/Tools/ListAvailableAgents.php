<?php

namespace App\Ai\Tools;

use App\Ai\Agents\AgentSelector;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Ai\Contracts\Tool;
use Laravel\Ai\Tools\Request;
use Stringable;

class ListAvailableAgents implements Tool
{
    public function description(): Stringable|string
    {
        return 'List all available AI agents and their descriptions.';
    }

    public function handle(Request $request): Stringable|string
    {
        $agents = AgentSelector::agents();
        $descriptions = AgentSelector::descriptions();

        $lines = [];
        foreach ($agents as $key => $class) {
            $desc = $descriptions[$key] ?? class_basename($class);
            $lines[] = "- {$key}: {$desc}";
        }

        return 'Available agents (' . count($agents) . "):\n" . implode("\n", $lines);
    }

    public function schema(JsonSchema $schema): array
    {
        return [];
    }
}
