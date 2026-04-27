<?php

namespace App\Ai\Agents;

use Illuminate\Support\Str;
use Laravel\Ai\Attributes\MaxTokens;
use Laravel\Ai\Contracts\Agent;
use Laravel\Ai\Promptable;
use Stringable;

#[MaxTokens(10)]
class AgentSelector implements Agent
{
    use Promptable;

    public static function agents(): array
    {
        $agents = [];
        foreach (glob(app_path('Ai/Agents/*.php')) as $file) {
            $className = basename($file, '.php');
            if ($className === 'AgentSelector') {
                continue;
            }
            $fqcn = "App\\Ai\\Agents\\{$className}";
            $key = Str::snake($className);
            $agents[$key] = $fqcn;
        }
        return $agents;
    }

    public static function tools(): array
    {
        $tools = [];
        foreach (glob(app_path('Ai/Tools/*.php')) as $file) {
            $className = basename($file, '.php');
            $fqcn = "App\\Ai\\Tools\\{$className}";
            try {
                if (class_exists($fqcn)) {
                    $instance = new $fqcn;
                    if ($instance instanceof \Laravel\Ai\Contracts\Tool) {
                        $tools[] = $instance;
                    }
                }
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("AgentSelector: skipping broken tool {$className}: " . $e->getMessage());
            }
        }
        return $tools;
    }

    public static function toolsExcluding(array $classNames): array
    {
        return array_values(array_filter(static::tools(), function ($tool) use ($classNames) {
            $short = (new \ReflectionClass($tool))->getShortName();
            return !in_array($short, $classNames, true);
        }));
    }

    public static function descriptions(): array
    {
        $descriptions = [];
        foreach (static::agents() as $key => $fqcn) {
            $descriptions[$key] = defined("{$fqcn}::DESCRIPTION")
                ? $fqcn::DESCRIPTION
                : (property_exists($fqcn, 'description') ? $fqcn::$description : $key);
        }
        return $descriptions;
    }

    public function instructions(): Stringable|string
    {
        $descriptions = static::descriptions();
        $list = implode("\n", array_map(
            fn($key, $desc) => "- {$key}: {$desc}",
            array_keys($descriptions),
            array_values($descriptions)
        ));

        return "You are an agent router. Based on the user message, respond with exactly one word — the key of the most suitable agent.\n\nAvailable agents:\n{$list}";
    }
}
