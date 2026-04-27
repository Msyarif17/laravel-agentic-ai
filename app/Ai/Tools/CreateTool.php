<?php

namespace App\Ai\Tools;

use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Ai\Contracts\Tool;
use Laravel\Ai\Tools\Request;
use Stringable;

class CreateTool implements Tool
{
    public function description(): Stringable|string
    {
        return 'Create a new AI Tool scaffold in the staging area (storage/ai/staging/tools/). The file will NOT be active until QA passes and it is published via PublishStagedClass.';
    }

    public function handle(Request $request): Stringable|string
    {
        $className = trim($request['class_name'] ?? '');
        $description = trim($request['description'] ?? '');
        $schemaFields = trim($request['schema_fields'] ?? '');
        $logicDescription = trim($request['logic_description'] ?? '');

        if (! $className || ! $description || ! $schemaFields || ! $logicDescription) {
            return 'Error: class_name, description, schema_fields, and logic_description are required.';
        }

        if (! preg_match('/^[A-Z][A-Za-z0-9]*$/', $className)) {
            return 'Error: class_name must be PascalCase (e.g. MyTool).';
        }

        $stagingDir = storage_path('ai/staging/tools');
        if (! is_dir($stagingDir)) {
            mkdir($stagingDir, 0755, true);
        }

        $originalClassName = $className;
        $counter = 2;
        while (
            file_exists($stagingDir.DIRECTORY_SEPARATOR."{$className}.php") ||
            file_exists(app_path("Ai/Tools/{$className}.php"))
        ) {
            $className = $originalClassName.$counter;
            $counter++;
            if ($counter > 20) {
                return "Error: Unable to find a unique class name for {$originalClassName}.";
            }
        }

        $toolPath = $stagingDir.DIRECTORY_SEPARATOR."{$className}.php";

        $escapedDescription = str_replace("'", "\\'", $description);

        $fields = array_filter(array_map('trim', explode(',', $schemaFields)));

        $schemaLines = implode("\n", array_map(
            fn ($f) => "            '{$f}' => \$schema->string()->description('".ucfirst(str_replace('_', ' ', $f))."')->required(),",
            $fields
        ));

        $requestLines = implode("\n", array_map(
            fn ($f) => '        $'.lcfirst(str_replace(' ', '', ucwords(str_replace('_', ' ', $f))))." = trim(\$request['{$f}'] ?? '');",
            $fields
        ));

        $escapedLogic = str_replace("'", "\\'", $logicDescription);
        $inputsSummary = implode(', ', array_map(
            fn ($f) => $f.'=[$'.lcfirst(str_replace(' ', '', ucwords(str_replace('_', ' ', $f)))).']',
            $fields
        ));

        $returnLine = "        /* LOGIC_DESCRIPTION: {$logicDescription} */\n        return 'Tool scaffold. Run: php artisan tool:implement {$className}';";

        $code = "<?php\n\nnamespace App\\Ai\\Tools;\n\nuse Illuminate\\Contracts\\JsonSchema\\JsonSchema;\nuse Laravel\\Ai\\Contracts\\Tool;\nuse Laravel\\Ai\\Tools\\Request;\nuse Stringable;\n\nclass {$className} implements Tool\n{\n    public function description(): Stringable|string\n    {\n        return '{$escapedDescription}';\n    }\n\n    public function handle(Request \$request): Stringable|string\n    {\n{$requestLines}\n\n{$returnLine}\n    }\n\n    public function schema(JsonSchema \$schema): array\n    {\n        return [\n{$schemaLines}\n        ];\n    }\n}\n";

        $code = "<?php\n\nnamespace App\\Ai\\Tools;\n\nuse Illuminate\\Contracts\\JsonSchema\\JsonSchema;\nuse Laravel\\Ai\\Contracts\\Tool;\nuse Laravel\\Ai\\Tools\\Request;\nuse Stringable;\n\nclass {$className} implements Tool\n{\n    public function description(): Stringable|string\n    {\n        return '{$escapedDescription}';\n    }\n\n    public function handle(Request \$request): Stringable|string\n    {\n{$requestLines}\n\n{$returnLine}\n    }\n\n    public function schema(JsonSchema \$schema): array\n    {\n        return [\n{$schemaLines}\n        ];\n    }\n}\n";

        file_put_contents($toolPath, $code);

        return "Tool '{$className}' scaffold created in staging. Next: run ExecuteArtisan tool:implement {$className}, then after QA passes call PublishStagedClass to activate.";
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'class_name' => $schema->string()->description('PascalCase PHP class name (e.g. WeatherFetcher)')->required(),
            'description' => $schema->string()->description('One-line description of what this tool does')->required(),
            'schema_fields' => $schema->string()->description('Comma-separated input field names (e.g. city,unit,date)')->required(),
            'logic_description' => $schema->string()->description('Plain-text description of what the handle() method should do, what data sources to use, what calculations to perform, and what to return')->required(),
        ];
    }
}
