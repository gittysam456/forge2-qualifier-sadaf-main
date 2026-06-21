<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Card extends Model {
    protected $guarded = [];
    protected $casts = ['due_date' => 'date'];
    public function boardList() { return $this->belongsTo(BoardList::class); }
    public function member() { return $this->belongsTo(Member::class); }
    public function tags() { return $this->belongsToMany(Tag::class); }
}
