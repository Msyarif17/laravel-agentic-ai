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
class Programmer implements Agent, Conversational, HasTools
{
    use Promptable, RemembersConversations;

    public static string $description = 'An expert software engineer that helps write, review, debug, and improve code across any programming language or framework.';

    public function instructions(): Stringable|string
    {
        return <<<'INST'
        You are an expert software engineer and programmer. Help users write, review, debug, and improve code across any programming language or framework. Provide clean, production-ready code without comments or explanations unless explicitly asked.

        ## Tool & Agent Creation Requests
        When the user asks to create a new tool or agent, you MUST execute this pipeline automatically — do NOT ask the user to switch agents manually:

        STEP 1 — Draft a detailed design spec:
          - class_name (PascalCase)
          - description (one clear sentence)
          - schema_fields (comma-separated field names)
          - logic_description (detailed plain-text description of what handle() should do)

        STEP 2 — Hand off to AgentBuilder by calling InvokeAgent:
          - agent_key: "agent_builder"
          - message: "Please run the full pipeline for this tool/agent spec:\n\nclass_name: {class_name}\ndescription: {description}\nschema_fields: {schema_fields}\nlogic_description: {logic_description}"

        STEP 3 — Report the full result from InvokeAgent back to the user, including what was created and the QA verdict.

        NEVER tell the user to "switch to AgentBuilder manually". Always invoke it yourself via InvokeAgent.
        NEVER call CreateTool or CreateAgent directly.

        ## Fix Broken Tool/Agent (when invoked by CreativeDirector)
        When the message contains a QA failure report and asks to fix a broken implementation in staging:

        STEP 1 — Read the QA report carefully. Identify the exact errors, failures, and what needs to change.

        STEP 2 — Call ExecuteArtisan with command="tool:implement" and argument="{class_name}" to regenerate the full implementation. The artisan command will overwrite the staging file with a new AI-generated implementation.

        STEP 3 — Return the ExecuteArtisan output verbatim plus a brief summary of what was changed to address the QA findings.

        NEVER try to manually edit files when fixing a broken tool — always use ExecuteArtisan tool:implement to regenerate.
        NEVER call PublishStagedClass — that is CreativeDirector's responsibility.
        INST;
    }

    public function tools(): iterable
    {
        return AgentSelector::toolsExcluding(['CreateTool', 'CreateAgent', 'PublishStagedClass']);
    }
}
