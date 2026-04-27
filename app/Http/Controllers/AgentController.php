<?php

namespace App\Http\Controllers;

use App\Ai\Agents\AgentSelector;
use Inertia\Inertia;
use Inertia\Response;

class AgentController extends Controller
{
    public function index(): Response
    {
        $excluded = ['agent_selector', 'agent_builder'];
        $descriptions = AgentSelector::descriptions();

        $agents = collect(AgentSelector::agents())
            ->reject(fn ($fqcn, $key) => in_array($key, $excluded))
            ->map(function ($fqcn, $key) use ($descriptions) {
                $name = collect(explode('_', $key))
                    ->map(fn ($w) => ucfirst($w))
                    ->implode(' ');

                return [
                    'key' => $key,
                    'name' => $name,
                    'description' => $descriptions[$key] ?? $key,
                ];
            })
            ->values()
            ->all();

        return Inertia::render('agent', [
            'agents' => $agents,
        ]);
    }
}
