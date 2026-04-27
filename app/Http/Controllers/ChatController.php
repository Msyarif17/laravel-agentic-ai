<?php

namespace App\Http\Controllers;

use App\Ai\Agents\AgentSelector;
use Carbon\Carbon;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Laravel\Ai\Contracts\ConversationStore;
use Laravel\Ai\Files\Base64Document;
use Laravel\Ai\Files\Base64Image;

class ChatController extends Controller
{
    public function show(Request $request, string $uuid): Response
    {
        $user = $request->user();

        $conversation = DB::table('agent_conversations')
            ->where('id', $uuid)
            ->where('user_id', $user->id)
            ->first();

        abort_unless($conversation !== null, 404);

        $messages = DB::table('agent_conversation_messages')
            ->where('conversation_id', $uuid)
            ->whereIn('role', ['user', 'assistant'])
            ->where(function ($query) {
                $query->where('role', 'user')
                    ->orWhere(function ($q) {
                        $q->where('role', 'assistant')->where('content', '!=', '');
                    });
            })
            ->orderBy('created_at')
            ->get()
            ->map(function ($row) {
                $entry = [
                    'id' => $row->id,
                    'role' => $row->role,
                    'content' => $row->content,
                    'time' => Carbon::parse($row->created_at)->format('H:i'),
                ];

                if ($row->role === 'user' && ! empty($row->attachments) && $row->attachments !== '[]') {
                    $rawAttachments = json_decode($row->attachments, true) ?? [];
                    $parsed = array_values(array_filter(array_map(function ($att, $i) {
                        if (empty($att['type'])) {
                            return null;
                        }
                        $kind = str_contains($att['type'], 'image') ? 'image' : 'file';
                        $label = $att['name'] ?? ($kind === 'image' ? 'Gambar' : 'File');
                        $entry = ['id' => 'att-'.$i, 'label' => $label, 'kind' => $kind];
                        if ($kind === 'image' && ! empty($att['base64']) && ! empty($att['mime'])) {
                            $entry['previewUrl'] = 'data:'.$att['mime'].';base64,'.$att['base64'];
                        }

                        return $entry;
                    }, $rawAttachments, array_keys($rawAttachments))));
                    if (! empty($parsed)) {
                        $entry['attachments'] = $parsed;
                    }
                }

                if ($row->role === 'assistant' && ! empty($row->tool_calls) && $row->tool_calls !== '[]') {
                    $toolCalls = json_decode($row->tool_calls, true) ?? [];
                    $toolResults = json_decode($row->tool_results ?? '[]', true) ?? [];

                    $resultsById = [];
                    foreach ($toolResults as $r) {
                        if (isset($r['id'])) {
                            $resultsById[$r['id']] = $r;
                        }
                    }

                    $activity = [];
                    foreach ($toolCalls as $call) {
                        $resultEntry = $resultsById[$call['id']] ?? null;
                        $activity[] = [
                            'toolId' => $call['id'],
                            'toolName' => $call['name'],
                            'arguments' => $call['arguments'] ?? [],
                            'result' => $resultEntry['result'] ?? null,
                            'successful' => $resultEntry !== null ? true : null,
                            'error' => null,
                        ];
                    }

                    if (! empty($activity)) {
                        $entry['activity'] = $activity;
                    }
                }

                return $entry;
            })
            ->values()
            ->all();

        $lastMessage = end($messages);
        $resumeMessage = ($lastMessage && $lastMessage['role'] === 'user') ? $lastMessage['content'] : null;

        return Inertia::render('chat', [
            'conversationId' => $uuid,
            'initialMessages' => $messages,
            'resumeMessage' => $resumeMessage,
        ]);
    }

    public function resume(Request $request, string $uuid): JsonResponse
    {
        $user = $request->user();

        $conversation = DB::table('agent_conversations')
            ->where('id', $uuid)
            ->where('user_id', $user->id)
            ->first();

        abort_unless($conversation !== null, 404);

        $lastMessage = DB::table('agent_conversation_messages')
            ->where('conversation_id', $uuid)
            ->orderByDesc('created_at')
            ->first();

        abort_unless($lastMessage && $lastMessage->role === 'user', 422);

        $validated = $request->validate(['model' => ['nullable', 'string']]);

        $provider = null;
        $model = null;

        if (! empty($validated['model']) && str_contains($validated['model'], ':')) {
            [$provider, $model] = explode(':', $validated['model'], 2);
        }

        DB::table('agent_conversation_messages')->where('id', $lastMessage->id)->delete();

        $channelName = 'chat.'.$uuid;

        $selection = (new AgentSelector)->prompt($lastMessage->content, provider: $provider, model: $model);
        $agentKey = trim(strtolower((string) $selection));
        if (! array_key_exists($agentKey, AgentSelector::agents())) {
            $agentKey = array_key_first(AgentSelector::agents());
        }
        $agentClass = AgentSelector::agents()[$agentKey];

        $agent = (new $agentClass)->continue($uuid, as: $user);

        $agent->broadcastOnQueue(
            $lastMessage->content,
            new PrivateChannel($channelName),
            [],
            provider: $provider,
            model: $model,
        );

        return response()->json([
            'channel' => $channelName,
            'conversation_id' => $uuid,
            'agent_key' => $agentKey,
        ]);
    }

    public function message(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'message' => ['required', 'string', 'max:10000'],
            'model' => ['nullable', 'string'],
            'conversation_id' => ['nullable', 'string'],
            'files' => ['nullable', 'array', 'max:10'],
            'files.*' => ['file', 'max:10240'],
        ]);

        $provider = null;
        $model = null;

        if (! empty($validated['model']) && str_contains($validated['model'], ':')) {
            [$provider, $model] = explode(':', $validated['model'], 2);
        }

        $user = $request->user();

        $conversationId = $validated['conversation_id'] ?? null;

        if (! $conversationId) {
            $title = mb_substr(trim($validated['message']), 0, 60);
            $conversationId = app(ConversationStore::class)->storeConversation($user->id, $title);
        }

        $channelName = 'chat.'.$conversationId;

        $selection = (new AgentSelector)->prompt($validated['message'], provider: $provider, model: $model);
        $agentKey = trim(strtolower((string) $selection));
        if (! array_key_exists($agentKey, AgentSelector::agents())) {
            $agentKey = array_key_first(AgentSelector::agents());
        }
        $agentClass = AgentSelector::agents()[$agentKey];

        $agent = (new $agentClass)->continue($conversationId, as: $user);

        $uploadedFiles = $request->file('files') ?? [];
        $imageAttachments = [];

        foreach ($uploadedFiles as $file) {
            $mime = $file->getMimeType() ?? '';
            $originalName = $file->getClientOriginalName();
            if (str_starts_with($mime, 'image/')) {
                $imageAttachments[] = (new Base64Image(
                    base64_encode($file->get()),
                    $mime,
                ))->as($originalName);
            } else {
                $imageAttachments[] = Base64Document::fromUpload($file)->as($originalName);
            }
        }

        $finalMessage = $validated['message'];

        $agent->broadcastOnQueue(
            $finalMessage,
            new PrivateChannel($channelName),
            $imageAttachments,
            provider: $provider,
            model: $model,
        );

        return response()->json([
            'channel' => $channelName,
            'conversation_id' => $conversationId,
            'agent_key' => $agentKey,
        ]);
    }

    public function destroy(Request $request, string $uuid): RedirectResponse
    {
        $user = $request->user();

        DB::table('agent_conversation_messages')->where('conversation_id', $uuid)->delete();
        DB::table('agent_conversations')->where('id', $uuid)->where('user_id', $user->id)->delete();

        return redirect()->route('chat');
    }

    public function destroyAll(Request $request): RedirectResponse
    {
        $user = $request->user();

        $ids = DB::table('agent_conversations')->where('user_id', $user->id)->pluck('id');
        DB::table('agent_conversation_messages')->whereIn('conversation_id', $ids)->delete();
        DB::table('agent_conversations')->where('user_id', $user->id)->delete();

        return redirect()->route('new');
    }
}
