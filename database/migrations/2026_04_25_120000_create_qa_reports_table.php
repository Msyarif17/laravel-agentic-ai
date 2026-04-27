<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('qa_reports', function (Blueprint $table) {
            $table->id();
            $table->string('agent_name');
            $table->string('severity')->default('medium');
            $table->text('issue_summary');
            $table->text('original_output');
            $table->text('expected_output')->nullable();
            $table->text('recommendation');
            $table->string('reported_by')->default('qa_inspector');
            $table->string('status')->default('open');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('qa_reports');
    }
};
