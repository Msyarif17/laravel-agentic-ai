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
class DocumentReaderAgent implements Agent, Conversational, HasTools
{
    use Promptable, RemembersConversations;

    public static string $description = 'Agent untuk membaca berbagai document';

    public function instructions(): Stringable|string
    {
        return <<<'INST'
Baca dokumen dan ekstraksi informasi yang relevan
        INST;
    }

    public function tools(): iterable
    {
        return AgentSelector::tools();
    }
}
