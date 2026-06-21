import React, { useState, useEffect } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { api } from './api';
import './index.css';
import { isPast, parseISO } from 'date-fns';

function App() {
  const [board, setBoard] = useState(null);
  const [tags, setTags] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [modalCard, setModalCard] = useState(null);

  const fetchData = async () => {
    try {
      const [boardRes, tagsRes, membersRes] = await Promise.all([
        api.get('/boards'),
        api.get('/tags'),
        api.get('/members')
      ]);
      
      let mainBoard = boardRes.data[0];
      if (!mainBoard) {
        await api.post('/seed');
        mainBoard = (await api.post('/boards', { title: 'Main Board' })).data;
        await api.post('/lists', { board_id: mainBoard.id, title: 'To Do', position: 1 });
        await api.post('/lists', { board_id: mainBoard.id, title: 'Doing', position: 2 });
        await api.post('/lists', { board_id: mainBoard.id, title: 'Done', position: 3 });
        
        const freshBoard = await api.get('/boards');
        mainBoard = freshBoard.data[0];
        
        const [freshTags, freshMembers] = await Promise.all([api.get('/tags'), api.get('/members')]);
        setTags(freshTags.data);
        setMembers(freshMembers.data);
      } else {
        setTags(tagsRes.data);
        setMembers(membersRes.data);
      }
      
      setBoard(mainBoard);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const onDragEnd = async (result) => {
    if (!result.destination) return;
    const { source, destination, draggableId } = result;

    if (source.droppableId === destination.droppableId && source.index === destination.index) return;

    const sourceList = board.lists.find(l => l.id == source.droppableId);
    const destList = board.lists.find(l => l.id == destination.droppableId);
    const card = sourceList.cards.find(c => c.id == draggableId);

    const newBoard = { ...board };
    const sList = newBoard.lists.find(l => l.id == source.droppableId);
    const dList = newBoard.lists.find(l => l.id == destination.droppableId);
    
    sList.cards.splice(source.index, 1);
    dList.cards.splice(destination.index, 0, card);
    card.board_list_id = dList.id;
    setBoard(newBoard);

    try {
      await api.post(`/cards/${card.id}/move`, {
        board_list_id: dList.id,
        position: destination.index
      });
    } catch (e) {
      console.error(e);
      fetchData(); 
    }
  };

  if (loading) return <div className="glass" style={{padding: '20px'}}>Loading...</div>;

  return (
    <>
      <header className="header glass">
        <h2>{board?.title || 'Kanban Board'}</h2>
        <button className="btn btn-primary" onClick={() => setModalCard({ board_list_id: board.lists[0].id })}>
          + Add Card
        </button>
      </header>

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="board-container">
          {board?.lists.map(list => (
            <div key={list.id} className="list-column glass">
              <div className="list-header">
                {list.title}
                <span style={{fontSize: '0.8rem', color: 'var(--text-muted)'}}>{list.cards?.length || 0}</span>
              </div>
              
              <Droppable droppableId={list.id.toString()}>
                {(provided, snapshot) => (
                  <div 
                    ref={provided.innerRef} 
                    {...provided.droppableProps}
                    style={{ minHeight: '100px', display: 'flex', flexDirection: 'column', gap: '10px' }}
                  >
                    {list.cards?.map((card, index) => {
                      const isOverdue = card.due_date && isPast(parseISO(card.due_date));
                      return (
                        <Draggable key={card.id.toString()} draggableId={card.id.toString()} index={index}>
                          {(provided, snapshot) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              {...provided.dragHandleProps}
                              className={`card-item ${isOverdue ? 'card-overdue' : ''}`}
                              onClick={() => setModalCard(card)}
                              style={{...provided.draggableProps.style, ...(snapshot.isDragging && {opacity: 0.8})}}
                            >
                              <div className="card-tags">
                                {card.tags?.map(t => (
                                  <span key={t.id} className="badge" style={{background: t.color}}>{t.name}</span>
                                ))}
                              </div>
                              <h4 style={{marginBottom: '8px'}}>{card.title}</h4>
                              {card.member && (
                                <div style={{fontSize: '0.8rem', color: 'var(--accent)'}}>
                                  👤 {card.member.name}
                                </div>
                              )}
                              {card.due_date && (
                                <div style={{fontSize: '0.8rem', color: isOverdue ? 'var(--danger)' : 'var(--text-muted)'}}>
                                  📅 {card.due_date}
                                </div>
                              )}
                            </div>
                          )}
                        </Draggable>
                      );
                    })}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </div>
          ))}
        </div>
      </DragDropContext>

      {modalCard && (
        <CardModal 
          card={modalCard} 
          tags={tags}
          members={members}
          onClose={() => setModalCard(null)} 
          onSave={fetchData} 
        />
      )}
    </>
  );
}

function CardModal({ card, tags, members, onClose, onSave }) {
  const isNew = !card.id;
  const [formData, setFormData] = useState({
    title: card.title || '',
    description: card.description || '',
    due_date: card.due_date || '',
    member_id: card.member_id || '',
    tags: card.tags?.map(t => t.id) || [],
    board_list_id: card.board_list_id
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (isNew) {
        await api.post('/cards', formData);
      } else {
        await api.put(`/cards/${card.id}`, formData);
      }
      onSave();
      onClose();
    } catch (e) {
      console.error(e);
      alert('Error saving card');
    }
  };

  const handleTagToggle = (tagId) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.includes(tagId) ? prev.tags.filter(t => t !== tagId) : [...prev.tags, tagId]
    }));
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <h3>{isNew ? 'Create Card' : 'Edit Card'}</h3>
        <form onSubmit={handleSubmit} style={{display: 'flex', flexDirection: 'column', gap: '12px'}}>
          <input 
            className="input" 
            placeholder="Title" 
            value={formData.title} 
            onChange={e => setFormData({...formData, title: e.target.value})} 
            required 
          />
          <textarea 
            className="input" 
            placeholder="Description" 
            rows="3"
            value={formData.description} 
            onChange={e => setFormData({...formData, description: e.target.value})} 
          />
          
          <div style={{display: 'flex', gap: '12px'}}>
            <div style={{flex: 1, display: 'flex', flexDirection: 'column', gap: '4px'}}>
              <label style={{fontSize: '0.8rem', color: 'var(--text-muted)'}}>Assignee</label>
              <select className="input" value={formData.member_id} onChange={e => setFormData({...formData, member_id: e.target.value})}>
                <option value="">Unassigned</option>
                {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <div style={{flex: 1, display: 'flex', flexDirection: 'column', gap: '4px'}}>
              <label style={{fontSize: '0.8rem', color: 'var(--text-muted)'}}>Due Date</label>
              <input 
                type="date" 
                className="input" 
                value={formData.due_date} 
                onChange={e => setFormData({...formData, due_date: e.target.value})} 
              />
            </div>
          </div>

          <div style={{display: 'flex', flexDirection: 'column', gap: '4px'}}>
            <label style={{fontSize: '0.8rem', color: 'var(--text-muted)'}}>Tags</label>
            <div style={{display: 'flex', gap: '8px', flexWrap: 'wrap'}}>
              {tags.map(t => (
                <div 
                  key={t.id} 
                  className="badge" 
                  style={{
                    background: t.color, 
                    cursor: 'pointer',
                    opacity: formData.tags.includes(t.id) ? 1 : 0.4,
                    border: formData.tags.includes(t.id) ? '2px solid white' : '2px solid transparent'
                  }}
                  onClick={() => handleTagToggle(t.id)}
                >
                  {t.name}
                </div>
              ))}
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default App;
