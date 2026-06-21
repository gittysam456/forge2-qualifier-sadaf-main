<?php
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\KanbanController;

Route::get('/boards', [KanbanController::class, 'getBoards']);
Route::post('/boards', [KanbanController::class, 'createBoard']);
Route::post('/lists', [KanbanController::class, 'createList']);
Route::post('/cards', [KanbanController::class, 'createCard']);
Route::put('/cards/{card}', [KanbanController::class, 'updateCard']);
Route::post('/cards/{card}/move', [KanbanController::class, 'moveCard']);
Route::delete('/cards/{card}', [KanbanController::class, 'deleteCard']);
Route::get('/tags', [KanbanController::class, 'getTags']);
Route::get('/members', [KanbanController::class, 'getMembers']);
Route::post('/seed', [KanbanController::class, 'seed']);
