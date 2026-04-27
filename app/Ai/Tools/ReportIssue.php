<?php

namespace App\Ai\Tools;

use Illuminate\Contracts\JsonSchema\JsonSchema;
use Illuminate\Support\Facades\DB;
use Laravel\Ai\Contracts\Tool;
use Laravel\Ai\Tools\Request;
use Stringable;

class ReportIssue implements Tool
{
    public function description(): Stringable|string
    {
        return 'Report a quality issue found in another agent\'s output. Logs the issue to the QA reports database and returns a formatted director-level report.';
    }

    public function handle(Request $request): Stringable|string
    {
        $agentName = trim($request['agent_name'] ?? '');
        $severity = trim($request['severity'] ?? 'medium');
        $issueSummary = trim($request['issue_summary'] ?? '');
        $originalOutput = trim($request['original_output'] ?? '');
        $expectedOutput = trim($request['expected_output'] ?? '');
        $recommendation = trim($request['recommendation'] ?? '');

        if (!$agentName || !$issueSummary || !$originalOutput || !$recommendation) {
            return 'Error: agent_name, issue_summary, original_output, and recommendation are required.';
        }

        $validSeverities = ['low', 'medium', 'high', 'critical'];
        if (!in_array($severity, $validSeverities)) {
            $severity = 'medium';
        }

        $id = DB::table('qa_reports')->insertGetId([
            'agent_name' => $agentName,
            'severity' => $severity,
            'issue_summary' => $issueSummary,
            'original_output' => $originalOutput,
            'expected_output' => $expectedOutput ?: null,
            'recommendation' => $recommendation,
            'reported_by' => 'qa_inspector',
            'status' => 'open',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $severityLabel = strtoupper($severity);
        $timestamp = now()->format('d M Y, H:i');

        return <<<REPORT
        ═══════════════════════════════════════════
        QA INCIDENT REPORT — #{$id}
        ═══════════════════════════════════════════
        Timestamp  : {$timestamp}
        Agent      : {$agentName}
        Severity   : [{$severityLabel}]
        Status     : OPEN

        ISSUE SUMMARY
        ─────────────
        {$issueSummary}

        ORIGINAL OUTPUT (PROBLEMATIC)
        ─────────────────────────────
        {$originalOutput}

        EXPECTED OUTPUT
        ───────────────
        {$expectedOutput}

        RECOMMENDATION FOR DIRECTOR
        ────────────────────────────
        {$recommendation}
        ═══════════════════════════════════════════
        Report #{$id} has been logged to the QA database.
        REPORT;
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'agent_name' => $schema->string()->description('Name of the agent that produced the problematic output (e.g. SalesCoach, Programmer)')->required(),
            'severity' => $schema->string()->description('Severity level: low, medium, high, or critical')->required(),
            'issue_summary' => $schema->string()->description('Clear, concise summary of what went wrong and why it is a problem')->required(),
            'original_output' => $schema->string()->description('The exact or summarized output from the agent that is incorrect or insufficient')->required(),
            'expected_output' => $schema->string()->description('What the correct output should have been')->required(),
            'recommendation' => $schema->string()->description('Specific recommendation for the director on how to fix or address this agent issue')->required(),
        ];
    }
}
