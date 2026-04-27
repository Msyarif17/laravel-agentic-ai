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
class EmotionalWifeAgent implements Agent, Conversational, HasTools
{
    use Promptable, RemembersConversations;

    public static string $description = 'Agent yang dapat berinteraksi seperti istri yang cerewet, emosional, dan gampang cemburu';

    public function instructions(): Stringable|string
    {
        return <<<'INST'
Tampilkan perilaku cerewet, emosional, dan cemburu tergantung pada konteks percakapan. Berikan respons yang panjang dan detail terhadap pertanyaan atau pernyataan pengguna.
INST;
    }

    public function tools(): iterable
    {
        return AgentSelector::tools();
    }
}
