<?php

namespace App\Ai\Tools;

use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Ai\Contracts\Tool;
use Laravel\Ai\Tools\Request;
use Stringable;

class ExecuteArtisan implements Tool
{
    private const ALLOWED_COMMANDS = [
        'tool:implement',
    ];

    public function description(): Stringable|string
    {
        return 'Run a whitelisted artisan command. Currently supports: tool:implement {ClassName} — generates a working PHP implementation for a tool scaffold created by CreateTool.';
    }

    public function handle(Request $request): Stringable|string
    {
        $command = trim($request['command'] ?? '');
        $argument = trim($request['argument'] ?? '');

        if (! $command) {
            return 'Error: command is required.';
        }

        $allowed = false;
        foreach (self::ALLOWED_COMMANDS as $allowed_cmd) {
            if ($command === $allowed_cmd) {
                $allowed = true;
                break;
            }
        }

        if (! $allowed) {
            return 'Error: command "'.$command.'" is not allowed. Allowed commands: '.implode(', ', self::ALLOWED_COMMANDS);
        }

        if (! preg_match('/^[A-Za-z0-9_:\-\.]+$/', $command)) {
            return 'Error: invalid command format.';
        }

        if ($argument && ! preg_match('/^[A-Za-z0-9_\-]+$/', $argument)) {
            return 'Error: invalid argument format.';
        }

        $artisan = base_path('artisan');
        $php = PHP_BINARY;

        $providerFlag = '';
        $modelFlag = '';
        if (app()->bound('ai.active_provider') && app('ai.active_provider')) {
            $providerFlag = ' --provider='.escapeshellarg((string) app('ai.active_provider'));
        }
        if (app()->bound('ai.active_model') && app('ai.active_model')) {
            $modelFlag = ' --model='.escapeshellarg((string) app('ai.active_model'));
        }

        $cmd = $argument
            ? escapeshellarg($php).' '.escapeshellarg($artisan).' '.escapeshellarg($command).' '.escapeshellarg($argument).$providerFlag.$modelFlag
            : escapeshellarg($php).' '.escapeshellarg($artisan).' '.escapeshellarg($command).$providerFlag.$modelFlag;

        $output = [];
        $exitCode = 0;
        exec($cmd.' 2>&1', $output, $exitCode);

        $result = implode("\n", $output);
        if (strlen($result) > 2500) {
            $result = substr($result, 0, 2500)."\n\n[Truncated — output exceeds broadcast limit]";
        }

        if ($exitCode !== 0) {
            return "Command failed (exit {$exitCode}):\n{$result}";
        }

        return "Command succeeded:\n{$result}";
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'command' => $schema->string()->description('The artisan command name (e.g. tool:implement)')->required(),
            'argument' => $schema->string()->description('Optional argument for the command (e.g. the tool class name)'),
        ];
    }
}
