<?php

namespace App\Providers;

use Carbon\CarbonImmutable;
use Illuminate\Queue\Events\JobFailed;
use Illuminate\Queue\Events\JobProcessing;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;
use Laravel\Ai\Jobs\BroadcastAgent;
use Laravel\Ai\Streaming\Events\Error as AiError;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();
        $this->captureActiveAiContext();
        $this->broadcastJobFailures();
    }

    protected function broadcastJobFailures(): void
    {
        Queue::failing(function (JobFailed $event) {
            $payload = $event->job->payload();
            if (!isset($payload['data']['command'])) {
                return;
            }
            try {
                $job = unserialize($payload['data']['command']);
            } catch (\Throwable) {
                return;
            }
            if (!$job instanceof BroadcastAgent) {
                return;
            }
            $message = $event->exception->getMessage();
            $errorEvent = new AiError(
                id: 'job-failed-' . time(),
                type: 'error',
                message: $message,
                recoverable: false,
                timestamp: time(),
            );
            try {
                $errorEvent->broadcastNow($job->channels);
            } catch (\Throwable) {
            }
        });
    }

    protected function captureActiveAiContext(): void
    {
        Queue::before(function (JobProcessing $event) {
            $payload = $event->job->payload();
            if (!isset($payload['data']['command'])) {
                return;
            }
            $job = unserialize($payload['data']['command']);
            if ($job instanceof BroadcastAgent) {
                app()->instance('ai.active_provider', $job->provider);
                app()->instance('ai.active_model', $job->model);
            }
        });
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
