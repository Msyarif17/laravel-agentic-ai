<?php

use App\Http\Controllers\AiModelController;
use App\Http\Controllers\ChatController;
use Illuminate\Support\Facades\Route;
use Laravel\Fortify\Features;

Route::inertia('/', 'welcome', [
    'canRegister' => Features::enabled(Features::registration()),
])->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::prefix('ai/models')->name('ai.models')->group(function () {
        Route::get('/', [AiModelController::class, 'index'])->name('.index');
        Route::get('/selected', [AiModelController::class, 'selected'])->name('.selected');
        Route::put('/selected', [AiModelController::class, 'select'])->name('.select');
    });

    Route::prefix('chat')->name('chat')->group(function () {
        Route::inertia('/', 'chat')->name('');
        Route::post('/message', [ChatController::class, 'message'])->name('.message');
    });

    Route::inertia('new', 'new')->name('new');
});

require __DIR__.'/settings.php';
