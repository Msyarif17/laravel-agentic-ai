<?php

namespace App\Ai\Tools;

use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Ai\Contracts\Tool;
use Laravel\Ai\Tools\Request;
use Stringable;

class ReadStagedFile implements Tool
{
    public function description(): Stringable|string
    {
        return 'Read the content of a staged tool or agent file from storage/ai/staging/. Use this before calling QAInspector so you can pass the actual implementation content for evaluation.';
    }

    public function handle(Request $request): Stringable|string
    {
        $className = trim($request['class_name'] ?? '');
        $type = trim($request['type'] ?? '');

        if (! $className || ! $type) {
            return 'Error: class_name and type (tool or agent) are required.';
        }

        if (! preg_match('/^[A-Z][A-Za-z0-9]*$/', $className)) {
            return 'Error: class_name must be PascalCase.';
        }

        if (! in_array($type, ['tool', 'agent'], true)) {
            return 'Error: type must be "tool" or "agent".';
        }

        $subdir = $type === 'tool' ? 'tools' : 'agents';
        $path = storage_path("ai/staging/{$subdir}/{$className}.php");

        if (! file_exists($path)) {
            return "Error: Staged {$type} '{$className}' not found at {$path}.";
        }

        $content = file_get_contents($path);

        if ($content === false) {
            return "Error: Could not read file at {$path}.";
        }

        if (strlen($content) > 3000) {
            $content = substr($content, 0, 3000)."\n\n[Truncated — exceeds broadcast limit]";
        }

        return $content;
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'class_name' => $schema->string()->description('PascalCase class name of the staged file to read (e.g. WeatherFetcher)')->required(),
            'type' => $schema->string()->description('Either "tool" or "agent"')->required(),
        ];
    }
}
