<?php
namespace App\Http\Controllers;

use App\Models\{Board, BoardList, Card, Tag, Member};
use Illuminate\Http\Request;

class KanbanController extends Controller
{
    public function getBoards() { 
        return response()->json(Board::with(['lists' => function($q) {
            $q->orderBy('position');
        }, 'lists.cards' => function($q) {
            $q->orderBy('position');
        }, 'lists.cards.tags', 'lists.cards.member'])->get()); 
    }
    
    public function createBoard(Request $request) { 
        return response()->json(Board::create($request->validate(['title' => 'required|string']))); 
    }

    public function createList(Request $request) {
        $data = $request->validate(['board_id' => 'required|exists:boards,id', 'title' => 'required|string', 'position' => 'integer']);
        return response()->json(BoardList::create($data));
    }

    public function createCard(Request $request) {
        $data = $request->validate([
            'board_list_id' => 'required|exists:board_lists,id',
            'title' => 'required|string',
            'description' => 'nullable|string',
            'member_id' => 'nullable|exists:members,id',
            'due_date' => 'nullable|date',
            'position' => 'integer'
        ]);
        $card = Card::create($data);
        if ($request->tags) {
            $card->tags()->sync($request->tags);
        }
        return response()->json($card->load('tags', 'member'));
    }

    public function updateCard(Request $request, Card $card) {
        $data = $request->validate([
            'title' => 'sometimes|string',
            'description' => 'nullable|string',
            'member_id' => 'nullable|exists:members,id',
            'due_date' => 'nullable|date',
            'position' => 'integer'
        ]);
        $card->update($data);
        if ($request->has('tags')) {
            $card->tags()->sync($request->tags);
        }
        return response()->json($card->load('tags', 'member'));
    }
    
    public function moveCard(Request $request, Card $card) {
        $data = $request->validate([
            'board_list_id' => 'required|exists:board_lists,id',
            'position' => 'required|integer'
        ]);
        $card->update($data);
        return response()->json($card);
    }
    
    public function deleteCard(Card $card) {
        $card->delete();
        return response()->json(['message' => 'deleted']);
    }

    public function getTags() { return response()->json(Tag::all()); }
    public function getMembers() { return response()->json(Member::all()); }
    
    public function seed() {
        Member::firstOrCreate(['email' => 'test@test.com'], ['name' => 'John Doe']);
        Member::firstOrCreate(['email' => 'jane@test.com'], ['name' => 'Jane Smith']);
        Tag::firstOrCreate(['name' => 'Urgent'], ['color' => '#ef4444']);
        Tag::firstOrCreate(['name' => 'Bug'], ['color' => '#eab308']);
        Tag::firstOrCreate(['name' => 'Feature'], ['color' => '#3b82f6']);
        return response()->json(['message' => 'seeded']);
    }
}
