<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AiController extends Controller
{
    private const PROVIDERS = [
        ['key' => 'openai', 'label' => 'OpenAI', 'placeholder' => 'sk-...', 'setting' => 'ai.openai_api_key', 'type' => 'key'],
        ['key' => 'anthropic', 'label' => 'Anthropic', 'placeholder' => 'sk-ant-...', 'setting' => 'ai.anthropic_api_key', 'type' => 'key'],
        ['key' => 'gemini', 'label' => 'Google Gemini', 'placeholder' => 'AIzaSy...', 'setting' => 'ai.gemini_api_key', 'type' => 'key'],
        ['key' => 'groq', 'label' => 'Groq', 'placeholder' => 'gsk_...', 'setting' => 'ai.groq_api_key', 'type' => 'key'],
        ['key' => 'deepseek', 'label' => 'DeepSeek', 'placeholder' => 'sk-...', 'setting' => 'ai.deepseek_api_key', 'type' => 'key'],
        ['key' => 'xai', 'label' => 'xAI (Grok)', 'placeholder' => 'xai-...', 'setting' => 'ai.xai_api_key', 'type' => 'key'],
        ['key' => 'mistral', 'label' => 'Mistral', 'placeholder' => 'API key', 'setting' => 'ai.mistral_api_key', 'type' => 'key'],
        ['key' => 'cohere', 'label' => 'Cohere', 'placeholder' => 'API key', 'setting' => 'ai.cohere_api_key', 'type' => 'key'],
        ['key' => 'elevenlabs', 'label' => 'ElevenLabs', 'placeholder' => 'API key', 'setting' => 'ai.elevenlabs_api_key', 'type' => 'key'],
        ['key' => 'ollama', 'label' => 'Ollama URL', 'placeholder' => 'http://localhost:11434', 'setting' => 'ai.ollama_url', 'type' => 'url'],
    ];

    public function edit(): Response
    {
        $configured = [];
        foreach (self::PROVIDERS as $provider) {
            $configured[$provider['key']] = filled(Setting::get($provider['setting']));
        }

        return Inertia::render('settings/ai', [
            'providers' => self::PROVIDERS,
            'configured' => $configured,
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $providerMap = array_column(self::PROVIDERS, null, 'key');

        $validated = $request->validate(
            array_fill_keys(
                array_column(self::PROVIDERS, 'key'),
                ['nullable', 'string', 'max:512'],
            ),
        );

        foreach ($validated as $key => $value) {
            $provider = $providerMap[$key] ?? null;
            if ($provider === null) {
                continue;
            }

            if ($value === null || $value === '') {
                continue;
            }

            Setting::set($provider['setting'], $value);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'AI configuration saved.']);

        return to_route('settings.ai.edit');
    }

    public function destroy(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'key' => ['required', 'string', 'in:'.implode(',', array_column(self::PROVIDERS, 'key'))],
        ]);

        $providerMap = array_column(self::PROVIDERS, null, 'key');
        $provider = $providerMap[$validated['key']];

        Setting::forget($provider['setting']);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'API key removed.']);

        return to_route('settings.ai.edit');
    }

    public static function providerSettingKey(string $providerKey): ?string
    {
        foreach (self::PROVIDERS as $provider) {
            if ($provider['key'] === $providerKey) {
                return $provider['setting'];
            }
        }

        return null;
    }
}
