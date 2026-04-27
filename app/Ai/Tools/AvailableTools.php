<?php

namespace App\Ai\Tools;

use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Ai\Contracts\Tool;
use Laravel\Ai\Tools\Request;
use Stringable;
use Illuminate\Support\Facades\File;

class AvailableTools implements Tool
{
    public function description(): Stringable|string
    {
        return 'Tool untuk mengetahui daftar tools yang tersedia';
    }

    public function handle(Request $request): Stringable|string
    {
        $toolName = trim($request['tool_name'] ?? '');
        $toolDescription = trim($request['tool_description'] ?? '');

        $tools = [];
        $toolFiles = File::glob(app_path('Ai/Tools/*.php'));

        foreach ($toolFiles as $file) {
            $toolClass = pathinfo($file, PATHINFO_FILENAME);
            $toolNamespace = 'App\\Ai\\Tools\\' . $toolClass;
            if (class_exists($toolNamespace) && is_subclass_of($toolNamespace, Tool::class)) {
                $tool = new $toolNamespace();
                $tools[] = [
                    'name' => $toolClass,
                    'description' => $tool->description(),
                ];
            }
        }

        if ($toolName) {
            $tool = collect($tools)->first(fn ($tool) => strtolower($tool['name']) === strtolower($toolName));
            if ($tool) {
                return $tool['description'];
            } else {
                return "Tool $toolName tidak ditemukan.";
            }
        } elseif ($toolDescription) {
            $matchingTools = collect($tools)->filter(fn ($tool) => strpos(strtolower($tool['description']), strtolower($toolDescription)) !== false)->all();
            if ($matchingTools) {
                return json_encode($matchingTools, JSON_PRETTY_PRINT);
            } else {
                return "Tidak ada tool yang deskripsinya mengandung '$toolDescription'.";
            }
        } else {
            return json_encode($tools, JSON_PRETTY_PRINT);
        }
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'tool_name' => $schema->string()->description('Tool name')->required(),
            'tool_description' => $schema->string()->description('Tool description')->required(),
        ];
    }
}
