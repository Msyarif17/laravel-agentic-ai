<?php

namespace App\Ai\Tools;

use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Ai\Contracts\Tool;
use Laravel\Ai\Tools\Request;
use Stringable;

class CreateAgent implements Tool
{
    public function description(): Stringable|string
    {
        return 'Create a new AI Agent class in the staging area (storage/ai/staging/agents/). The agent will NOT be active until QA passes and it is published via PublishStagedClass.';
    }

    public function handle(Request $request): Stringable|string
    {
        $className = trim($request['class_name'] ?? '');
        $description = trim($request['description'] ?? '');
        $instructions = trim($request['instructions'] ?? '');

        if (! $className || ! $description || ! $instructions) {
            return 'Error: class_name, description, and instructions are required.';
        }

        if (! preg_match('/^[A-Z][A-Za-z0-9]*$/', $className)) {
            return 'Error: class_name must be PascalCase (e.g. TechSupport).';
        }

        $stagingDir = storage_path('ai/staging/agents');
        if (! is_dir($stagingDir)) {
            mkdir($stagingDir, 0755, true);
        }

        $originalClassName = $className;
        $counter = 2;
        while (
            file_exists($stagingDir.DIRECTORY_SEPARATOR."{$className}.php") ||
            file_exists(app_path("Ai/Agents/{$className}.php"))
        ) {
            $className = $originalClassName.$counter;
            $counter++;
            if ($counter > 20) {
                return "Error: Unable to find a unique class name for {$originalClassName}.";
            }
        }

        $agentPath = $stagingDir.DIRECTORY_SEPARATOR."{$className}.php";

        $escapedDescription = str_replace("'", "\\'", $description);

        $code = "<?php\n\nnamespace App\\Ai\\Agents;\n\nuse Laravel\\Ai\\Attributes\\Timeout;\nuse Laravel\\Ai\\Concerns\\RemembersConversations;\nuse Laravel\\Ai\\Contracts\\Agent;\nuse Laravel\\Ai\\Contracts\\Conversational;\nuse Laravel\\Ai\\Contracts\\HasTools;\nuse Laravel\\Ai\\Promptable;\nuse Stringable;\n\n#[Timeout(0)]\nclass {$className} implements Agent, Conversational, HasTools\n{\n    use Promptable, RemembersConversations;\n\n    public static string \$description = '{$escapedDescription}';\n\n    public function instructions(): Stringable|string\n    {\n        return <<<'INST'\n{$instructions}\nINST;\n    }\n\n    public function tools(): iterable\n    {\n        return AgentSelector::tools();\n    }\n}\n";

        file_put_contents($agentPath, $code);

        return "Agent '{$className}' created in staging. It will become available after QA passes and PublishStagedClass is called.";
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'class_name' => $schema->string()->description('PascalCase PHP class name (e.g. TechSupport)')->required(),
            'description' => $schema->string()->description('One-line description of what this agent does')->required(),
            'instructions' => $schema->string()->description('The full system prompt the agent should follow. Write detailed role, responsibilities, and behavior rules as plain text.')->required(),
        ];
    }
}
