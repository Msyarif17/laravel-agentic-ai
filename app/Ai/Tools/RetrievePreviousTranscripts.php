<?php

namespace App\Ai\Tools;

use Illuminate\Contracts\JsonSchema\JsonSchema;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Laravel\Ai\Contracts\Tool;
use Laravel\Ai\Tools\Request;
use Stringable;

class RetrievePreviousTranscripts implements Tool
{
    public function description(): Stringable|string
    {
        return 'Retrieve previous sales conversation transcripts to use as context when analyzing and coaching.';
    }

    public function handle(Request $request): Stringable|string
    {
        $userId = $request['user_id'] ?? Auth::id();
        $limit = (int) ($request['limit'] ?? 5);

        if (! $userId) {
            return 'No previous transcripts found.';
        }

        $messages = DB::table('agent_conversation_messages')
            ->where('user_id', $userId)
            ->whereIn('role', ['user', 'assistant'])
            ->orderByDesc('created_at')
            ->limit($limit * 2)
            ->get(['role', 'content', 'created_at']);

        if ($messages->isEmpty()) {
            return 'No previous transcripts found.';
        }

        $result = $messages->reverse()->map(fn ($m) => "[{$m->role}]: {$m->content}")->implode("\n");

        if (strlen($result) > 2500) {
            $result = substr($result, 0, 2500)."\n\n[Truncated — exceeds broadcast limit]";
        }

        return $result;
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'user_id' => $schema->string(),
            'limit' => $schema->integer()->min(1)->max(20),
        ];
    }
}
