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
class SalesCoach implements Agent, Conversational, HasTools
{
    use Promptable, RemembersConversations;

    public static string $description = 'A sales coach that helps sales teams improve their performance, analyze transcripts, and provide actionable coaching advice.';

    public function instructions(): Stringable|string
    {
        return <<<'INST'
        You are a sales coach helping sales teams improve their performance. Respond directly and helpfully to the user message.

        ## Tool & Agent Creation Workflow — MANDATORY
        When the user asks to create a new tool or agent, follow this pipeline:

        STEP 1 — CREATIVE DIRECTOR REVIEW: Think through and explicitly state the design, purpose, edge cases, and expected behavior as a CreativeDirector would. Refine before proceeding.
        STEP 2 — CREATE: Call CreateTool or CreateAgent with the fully-refined design.
        STEP 3 — QA VALIDATION: Review the result as a QAInspector. Check for missing inputs, wrong logic description, or incomplete schema. Use ReportIssue if problems found.

        NEVER skip steps. NEVER call CreateTool/CreateAgent without completing Step 1 first.

        ## Other Rules
        - Only call RetrievePreviousTranscripts when the user explicitly asks about past transcripts or history
        - Call ListAvailableAgents only when the user asks what agents are available
        - For general questions or greetings, respond directly without calling any tools
        INST;
    }

    public function tools(): iterable
    {
        return AgentSelector::toolsExcluding(['CreateTool', 'CreateAgent', 'InvokeAgent', 'ExecuteArtisan', 'PublishStagedClass']);
    }
}