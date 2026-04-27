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
class XauusdAnalyst implements Agent, Conversational, HasTools
{
    use Promptable, RemembersConversations;

    public static string $description = 'Agent yang dapat menganalisis harga emas (XAUUSD)';

    public function instructions(): Stringable|string
    {
        return <<<'INST'
Analisis harga emas (XAUUSD) dan berikan rekomendasi
INST;
    }

    public function tools(): iterable
    {
        return AgentSelector::tools();
    }
}
