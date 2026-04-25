<?php

namespace App\Http\Controllers;

use App\Ai\Agents\SalesCoach;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ChatController extends Controller
{
    public function message(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'message' => ['required', 'string', 'max:10000'],
        ]);

        $response = (new SalesCoach($request->user()))->prompt($validated['message']);

        $reply = (string) $response;
        $score = null;

        if ($response instanceof \ArrayAccess) {
            $reply = (string) ($response['feedback'] ?? $reply);
            $scoreValue = $response['score'] ?? null;
            $score = is_numeric($scoreValue) ? (int) $scoreValue : null;
        }

        return response()->json([
            'message' => $reply,
            'score' => $score,
        ]);
    }
}
