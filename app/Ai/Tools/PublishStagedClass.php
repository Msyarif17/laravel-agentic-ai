<?php

namespace App\Ai\Tools;

use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Ai\Contracts\Tool;
use Laravel\Ai\Tools\Request;
use Stringable;

class PublishStagedClass implements Tool
{
    public function description(): Stringable|string
    {
        return 'Promote a staged tool or agent from storage/ai/staging/ to app/Ai/ after QA has passed. Only call this when QA explicitly approved the class.';
    }

    public function handle(Request $request): Stringable|string
    {
        $className = trim($request['class_name'] ?? '');
        $type = trim($request['type'] ?? '');

        if (!$className || !$type) {
            return 'Error: class_name and type (tool or agent) are required.';
        }

        if (!preg_match('/^[A-Z][A-Za-z0-9]*$/', $className)) {
            return 'Error: class_name must be PascalCase.';
        }

        if (!in_array($type, ['tool', 'agent'], true)) {
            return 'Error: type must be "tool" or "agent".';
        }

        $typeDir = $type === 'tool' ? 'tools' : 'agents';
        $stagingPath = storage_path("ai/staging/{$typeDir}/{$className}.php");

        if (!file_exists($stagingPath)) {
            return "Error: Staged file not found at storage/ai/staging/{$typeDir}/{$className}.php";
        }

        $php = PHP_BINARY;
        $syntaxCheck = shell_exec(escapeshellarg($php) . ' -l ' . escapeshellarg($stagingPath) . ' 2>&1');
        if (!str_contains((string) $syntaxCheck, 'No syntax errors')) {
            return "Error: PHP syntax check failed before publishing:\n" . trim((string) $syntaxCheck);
        }

        $destDir = $type === 'tool' ? app_path('Ai/Tools') : app_path('Ai/Agents');
        $destPath = $destDir . DIRECTORY_SEPARATOR . "{$className}.php";

        if (file_exists($destPath)) {
            return "Error: {$className} already exists in production at app/Ai/" . ($type === 'tool' ? 'Tools' : 'Agents') . "/.";
        }

        copy($stagingPath, $destPath);
        unlink($stagingPath);

        $location = $type === 'tool' ? "app/Ai/Tools/{$className}.php" : "app/Ai/Agents/{$className}.php";
        return "{$className} published successfully to {$location}. It is now active.";
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'class_name' => $schema->string()->description('PascalCase class name to publish (e.g. PdfReaderTool)')->required(),
            'type' => $schema->string()->description('Either "tool" or "agent"')->required(),
        ];
    }
}
