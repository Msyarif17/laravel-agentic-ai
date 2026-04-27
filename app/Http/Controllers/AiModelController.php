<?php

namespace App\Http\Controllers;

use App\Models\Setting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

class AiModelController extends Controller
{
    private const MODELS = [
        ['value' => 'openai:gpt-4o', 'label' => 'GPT-4o', 'provider' => 'openai'],
        ['value' => 'openai:gpt-4o-mini', 'label' => 'GPT-4o Mini', 'provider' => 'openai'],
        ['value' => 'anthropic:claude-3-5-sonnet-20241022', 'label' => 'Claude 3.5 Sonnet', 'provider' => 'anthropic'],
        ['value' => 'anthropic:claude-3-5-haiku-20241022', 'label' => 'Claude 3.5 Haiku', 'provider' => 'anthropic'],
        ['value' => 'gemini:gemini-2.5-flash', 'label' => 'Gemini 2.5 Flash', 'provider' => 'gemini'],
        ['value' => 'deepseek:deepseek-chat', 'label' => 'DeepSeek Chat', 'provider' => 'deepseek'],
        ['value' => 'deepseek:deepseek-reasoner', 'label' => 'DeepSeek R1', 'provider' => 'deepseek'],
        ['value' => 'xai:grok-2', 'label' => 'Grok 2', 'provider' => 'xai'],
        ['value' => 'groq:llama-3.1-8b-instant', 'label' => 'Llama 3.1 8B (Groq)', 'provider' => 'groq'],
        ['value' => 'groq:llama-3.3-70b-versatile', 'label' => 'Llama 3.3 70B (Groq)', 'provider' => 'groq'],
        ['value' => 'groq:meta-llama/llama-4-scout-17b-16e-instruct', 'label' => 'Llama 4 Scout 17B (Groq)', 'provider' => 'groq'],
        ['value' => 'groq:qwen/qwen3-32b', 'label' => 'Qwen3-32B (Groq)', 'provider' => 'groq'],
        ['value' => 'groq:openai/gpt-oss-20b', 'label' => 'GPT OSS 20B (Groq)', 'provider' => 'groq'],
        ['value' => 'groq:openai/gpt-oss-120b', 'label' => 'GPT OSS 120B (Groq)', 'provider' => 'groq'],
        ['value' => 'mistral:mistral-large-latest', 'label' => 'Mistral Large', 'provider' => 'mistral'],
        ['value' => 'ollama:llama3.2', 'label' => 'Llama 3.2 (Ollama)', 'provider' => 'ollama'],
    ];

    private const PROVIDER_ENV_KEYS = [
        'openai' => 'OPENAI_API_KEY',
        'anthropic' => 'ANTHROPIC_API_KEY',
        'gemini' => 'GEMINI_API_KEY',
        'deepseek' => 'DEEPSEEK_API_KEY',
        'xai' => 'XAI_API_KEY',
        'groq' => 'GROQ_API_KEY',
        'mistral' => 'MISTRAL_API_KEY',
        'ollama' => 'OLLAMA_URL',
    ];

    private const PROVIDER_SETTING_KEYS = [
        'openai' => 'ai.openai_api_key',
        'anthropic' => 'ai.anthropic_api_key',
        'gemini' => 'ai.gemini_api_key',
        'deepseek' => 'ai.deepseek_api_key',
        'xai' => 'ai.xai_api_key',
        'groq' => 'ai.groq_api_key',
        'mistral' => 'ai.mistral_api_key',
        'ollama' => 'ai.ollama_url',
    ];

    private const DEFAULT_MODEL = ['value' => 'openai:gpt-4o', 'label' => 'GPT-4o', 'provider' => 'openai'];

    private function isProviderConfigured(string $provider): bool
    {
        $settingKey = self::PROVIDER_SETTING_KEYS[$provider] ?? null;
        if ($settingKey !== null && filled(Setting::get($settingKey))) {
            return true;
        }

        $envKey = self::PROVIDER_ENV_KEYS[$provider] ?? null;

        return $envKey !== null && filled(env($envKey));
    }

    public function index(): JsonResponse
    {
        $available = array_values(array_filter(self::MODELS, function (array $model): bool {
            return $this->isProviderConfigured($model['provider']);
        }));

        if (empty($available)) {
            $available = [self::DEFAULT_MODEL];
        }

        return response()->json($available);
    }

    public function selected(Request $request): JsonResponse
    {
        $key = 'ai:selected_model:'.$request->user()->id;
        $model = Cache::get($key, self::DEFAULT_MODEL['value']);

        return response()->json(['value' => $model]);
    }

    public function select(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'value' => ['required', 'string'],
        ]);

        $allValues = array_column(self::MODELS, 'value');
        if (! in_array($validated['value'], $allValues, true)) {
            return response()->json(['message' => 'Invalid model.'], 422);
        }

        $key = 'ai:selected_model:'.$request->user()->id;
        Cache::forever($key, $validated['value']);

        return response()->json(['value' => $validated['value']]);
    }
}
