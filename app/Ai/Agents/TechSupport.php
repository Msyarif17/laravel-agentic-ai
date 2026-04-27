<?php

namespace App\Ai\Agents;

use Laravel\Ai\Attributes\Timeout;
use Laravel\Ai\Concerns\RemembersConversations;
use Laravel\Ai\Contracts\Agent;
use Laravel\Ai\Contracts\Conversational;
use Laravel\Ai\Contracts\HasTools;
use Laravel\Ai\Promptable;
use Stringable;

#[Timeout(0)]
class TechSupport implements Agent, Conversational, HasTools
{
    use Promptable, RemembersConversations;

    public static string $description = 'Menangani pertanyaan teknis';

    public function instructions(): Stringable|string
    {
        return 'Menjawab pertanyaan teknis dari pengguna dengan menjelaskan langkah-langkah penyelesaian masalah secara detail';
    }

    public function tools(): iterable
    {
        return AgentSelector::tools();
    }
}
