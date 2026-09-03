import React, { useState, useRef } from 'react';
import { DndContext, closestCenter, TouchSensor, MouseSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, useSortable, rectSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { playSound } from '../utils/sounds';

const triggerVibrate = (pattern) => {
    if (navigator.vibrate) navigator.vibrate(pattern);
};

const getDueDateClass = (dateString) => {
    if (!dateString) return '';
    const today = new Date(); today.setHours(0,0,0,0);
    const due = new Date(dateString); due.setHours(0,0,0,0);
    if (due < today) return 'text-overdue';
    if (due.getTime() === today.getTime()) return 'text-today';
    return 'text-future';
};

const PALETTE = ['#00e5ff', '#ff00ff', '#00ff88', '#ff1744', '#ffb300', '#b026ff', '#39ff14', '#ff3366'];

/* ==============================================================
   קומפוננטת כרטיסיית פתק (קטגוריה)
============================================================== */
const SortableCategoryCard = ({ cat, setActiveCategory, dispatch }) => {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: cat.id });
    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.7 : 1,
        scale: isDragging ? 1.05 : 1,
        zIndex: isDragging ? 99 : 1,
        '--card-accent': cat.accentColor || 'var(--primary)'
    };

    const [isEditing, setIsEditing] = useState(false);
    const [editTitle, setEditTitle] = useState(cat.title);
    const [editColor, setEditColor] = useState(cat.accentColor || '#00e5ff');

    const totalTasks = cat.tasks.length;
    const completedTasks = cat.tasks.filter(t => t.isCompleted).length;
    const isAllDone = totalTasks > 0 && totalTasks === completedTasks;

    const handleSave = () => {
        dispatch({ type: 'EDIT_CATEGORY', payload: { categoryId: cat.id, title: editTitle, color: editColor } });
        setIsEditing(false);
    };

    return (
        <div ref={setNodeRef} style={style} className={`note-card gpu-accel ${isAllDone ? 'all-done-glow' : ''}`}>
            <div className="note-header">
                {isEditing ? (
                    <input className="edit-input" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} onClick={e => e.stopPropagation()} autoFocus />
                ) : (
                    <h3 className={isAllDone ? 'text-strike-light' : ''} onClick={() => setActiveCategory(cat)}>{cat.title}</h3>
                )}

                <div className="note-actions">
                    {isEditing ? (
                        <button className="icon-btn btn-save" onClick={handleSave}>✔</button>
                    ) : (
                        <>
                            <div {...attributes} {...listeners} className="drag-handle" title="גרור לסידור">✋</div>
                            <button className="icon-btn" onClick={() => setIsEditing(true)}>✎</button>
                        </>
                    )}
                </div>
            </div>

            {isEditing && (
                <div className="color-picker">
                    {PALETTE.map(c => (
                        <span key={c} className={`color-dot ${editColor === c ? 'selected' : ''}`} style={{background: c}} onClick={() => setEditColor(c)}></span>
                    ))}
                </div>
            )}

            <div className="note-meta" onClick={() => !isEditing && setActiveCategory(cat)}>
                <div className="progress-bar">
                    <div className="progress-fill" style={{ background: cat.accentColor, width: `${totalTasks ? (completedTasks / totalTasks) * 100 : 0}%` }}></div>
                </div>
                <span>{isAllDone ? '🏆 הכל הושלם!' : `${completedTasks} / ${totalTasks} הושלמו`}</span>
            </div>
        </div>
    );
};

/* ==============================================================
   קומפוננטת שורת משימה (כולל מצב עריכה מורחב)
============================================================== */
const TaskRow = ({ task, cat, dispatch, isFocusMode }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [editText, setEditText] = useState(task.text);
    const [editDate, setEditDate] = useState(task.dueDate || '');
    const [editPriority, setEditPriority] = useState(task.priority || false);
    const [newSubtaskText, setNewSubtaskText] = useState('');

    const [swipeOffset, setSwipeOffset] = useState(0);
    const touchStartX = useRef(null);

    const toggleTask = () => {
        dispatch({ type: 'TOGGLE_TASK', payload: { categoryId: cat.id, taskId: task.id }});
        if (!task.isCompleted) {
            const completed = cat.tasks.filter(t => t.isCompleted).length;
            if (completed + 1 === cat.tasks.length) playSound('success');
            else playSound('pop');
        }
        triggerVibrate(40);
    };

    const handleTouchStart = (e) => {
        if (isEditing) return; // מבטל מגע סווייפ בזמן עריכה
        touchStartX.current = e.touches[0].clientX;
    };
    const handleTouchMove = (e) => {
        if (isEditing || !touchStartX.current) return;
        const diffX = e.touches[0].clientX - touchStartX.current;
        setSwipeOffset(diffX);
    };
    const handleTouchEnd = () => {
        if (isEditing) return;
        if (swipeOffset > 90) {
            toggleTask();
            playSound('swish');
        } else if (swipeOffset < -90) {
            setIsEditing(true);
            playSound('pop');
        }
        setSwipeOffset(0);
        touchStartX.current = null;
    };

    const savePendingSubtask = () => {
        if(newSubtaskText.trim()) {
            dispatch({type: 'ADD_SUBTASK', payload: {categoryId: cat.id, taskId: task.id, text: newSubtaskText}});
            setNewSubtaskText('');
        }
    };

    const handleSaveTask = () => {
        savePendingSubtask();
        if(editText.trim()) {
            dispatch({ type: 'EDIT_TASK', payload: { categoryId: cat.id, taskId: task.id, text: editText, dueDate: editDate, priority: editPriority } });
            setIsEditing(false);
        }
    };

    // ==========================================================
    // תצוגת כרטיסיית עריכה מורחבת (מונעת התנגשויות והסתרת כפתורים)
    // ==========================================================
    if (isEditing) {
        return (
            <li className="swipe-container smooth-pop" style={{ background: 'rgba(20, 20, 25, 0.95)', padding: '15px', borderRadius: '12px', border: `1px solid ${cat.accentColor}`, margin: '10px 0', boxShadow: `0 0 15px ${cat.accentColor}33`, zIndex: 10 }}>
                <h4 style={{marginTop: 0, marginBottom: '15px', color: '#fff', fontSize: '1.1rem'}}>✏️ עריכת משימה</h4>

                <div className="edit-task-box" style={{display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '15px', width: '100%'}}>
                    <input className="edit-input" style={{flex: '1 1 100%'}} value={editText} onChange={(e) => setEditText(e.target.value)} autoFocus placeholder="שם המשימה..." />
                    <div style={{display: 'flex', gap: '10px', width: '100%'}}>
                        <input type="date" className="edit-input date-input" style={{flex: 1}} value={editDate} onChange={(e) => setEditDate(e.target.value)} />
                        <button className={`icon-btn priority-toggle ${editPriority ? 'active-priority' : ''}`} onClick={() => setEditPriority(!editPriority)}>🔥</button>
                    </div>
                </div>

                <div className="subtasks-box" style={{marginBottom: '20px', background: 'rgba(0,0,0,0.4)'}}>
                    {task.subtasks?.map(st => (
                        <div key={st.id} className="subtask-row">
                            <input type="checkbox" checked={st.isCompleted} onChange={() => dispatch({type: 'TOGGLE_SUBTASK', payload: {categoryId: cat.id, taskId: task.id, subtaskId: st.id}})} />
                            <span className={st.isCompleted ? 'text-strike-light' : ''}>{st.text}</span>
                            <button className="icon-btn-small" onClick={() => dispatch({type:'DELETE_SUBTASK', payload:{categoryId: cat.id, taskId: task.id, subtaskId: st.id}})}>✖</button>
                        </div>
                    ))}
                    <div style={{display: 'flex', gap: '8px', marginTop: '10px'}}>
                        <input
                            className="subtask-input flex-1"
                            style={{margin: 0}}
                            placeholder="תת-משימה חדשה..."
                            value={newSubtaskText}
                            onChange={(e) => setNewSubtaskText(e.target.value)}
                            onKeyDown={(e) => { if(e.key === 'Enter') savePendingSubtask(); }}
                        />
                        <button className="action-btn btn-save" onClick={savePendingSubtask}>+</button>
                    </div>
                </div>

                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                    <button className="action-btn btn-del" onClick={() => dispatch({ type: 'DELETE_TASK', payload: { categoryId: cat.id, taskId: task.id }})}>מחיקה</button>
                    <div style={{display: 'flex', gap: '10px'}}>
                        <button className="action-btn" style={{color: '#a1a1aa', borderColor: '#555'}} onClick={() => { setIsEditing(false); setSwipeOffset(0); }}>ביטול</button>
                        <button className="neon-btn-primary" style={{padding: '8px 15px', fontSize: '1rem'}} onClick={handleSaveTask}>שמור</button>
                    </div>
                </div>
            </li>
        );
    }

    // ==========================================================
    // תצוגת שורה רגילה (צפייה והחלקה)
    // ==========================================================
    return (
        <li className={`swipe-container smooth-pop ${task.isCompleted ? 'completed-row' : ''} ${task.priority && !task.isCompleted ? 'priority-glow' : ''}`} style={{'--row-accent': cat.accentColor || 'var(--primary)'}}>

            <div className="swipe-background" style={{ opacity: Math.abs(swipeOffset) / 100 }}>
                <div className="swipe-action left" style={{ opacity: swipeOffset < 0 ? 1 : 0 }}>✏️ עריכה</div>
                <div className="swipe-action right" style={{ opacity: swipeOffset > 0 ? 1 : 0 }}>{task.isCompleted ? '❌ בטל' : '✔️ סמן'}</div>
            </div>

            <div className="swipe-foreground task-row flex-col" style={{ transform: `translate3d(${swipeOffset}px, 0, 0)`, transition: swipeOffset === 0 ? 'transform 0.3s' : 'none' }} onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd}>
                <div className="task-main-row">
                    <label className="custom-checkbox hide-on-mobile"><input type="checkbox" checked={task.isCompleted} onChange={toggleTask} /><span className="checkmark"></span></label>

                    <div className="task-text-container">
                        <div style={{display: 'flex', flexDirection: 'column'}}>
                            <span className={task.isCompleted ? 'text-done' : 'text-pending'}>
                                {task.priority && !task.isCompleted && <span title="דחוף!" style={{marginRight:'5px'}}>🔥</span>}{task.text}
                            </span>
                            {!task.isCompleted && task.dueDate && <span className={`due-date ${getDueDateClass(task.dueDate)}`}>📅 {new Date(task.dueDate).toLocaleDateString('he-IL')}</span>}
                        </div>
                        {cat.title && isFocusMode && <span className="task-badge" style={{color: cat.accentColor, background: `${cat.accentColor}22`}}>{cat.title}</span>}
                    </div>

                    <div className="task-actions-row hide-on-mobile">
                        <button className="action-btn btn-edit" onClick={() => setIsEditing(true)}>ערוך</button>
                        <button className="action-btn btn-del" onClick={() => dispatch({ type: 'DELETE_TASK', payload: { categoryId: cat.id, taskId: task.id }})}>מחק</button>
                    </div>
                </div>

                {task.subtasks?.length > 0 && (
                    <div className="subtasks-box">
                        {task.subtasks.map(st => (
                            <div key={st.id} className="subtask-row">
                                <input type="checkbox" checked={st.isCompleted} onChange={() => dispatch({type: 'TOGGLE_SUBTASK', payload: {categoryId: cat.id, taskId: task.id, subtaskId: st.id}})} />
                                <span className={st.isCompleted ? 'text-strike-light' : ''}>{st.text}</span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </li>
    );
};

/* ==============================================================
   קומפוננטה ראשית (TaskManager)
============================================================== */
export default function TaskManager({ categories, dispatch, activeCategory, setActiveCategory, searchQuery }) {
    const [newCatTitle, setNewCatTitle] = useState('');
    const [newTaskText, setNewTaskText] = useState('');
    const [newTaskDate, setNewTaskDate] = useState('');
    const [isPriority, setIsPriority] = useState(false);
    const [zenMode, setZenMode] = useState(false);

    const sensors = useSensors(
        useSensor(MouseSensor, { activationConstraint: { distance: 10 } }),
        useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } })
    );

    if (searchQuery.trim() !== '') {
        const searchResults = categories.flatMap(cat => cat.tasks.filter(t => t.text.toLowerCase().includes(searchQuery.toLowerCase())).map(t => ({ ...t, cat })));
        return (
            <div className="fullscreen-view fade-in-gpu">
                <h2 className="category-title-large">🔍 תוצאות חיפוש</h2>
                <ul className="tasks-list">
                    {searchResults.length === 0 ? <p className="text-gray text-center">לא נמצאו משימות.</p> : searchResults.map(task => <TaskRow key={task.id} task={task} cat={task.cat} dispatch={dispatch} isFocusMode={true} />)}
                </ul>
            </div>
        );
    }

    if (!activeCategory) {
        return (
            <div className="grid-view fade-in-gpu">
                <div className="input-glow-box gpu-accel">
                    <input value={newCatTitle} onChange={e => setNewCatTitle(e.target.value)} placeholder="שם למרחב חדש..." />
                    <button className="neon-btn-primary" onClick={() => { if(newCatTitle.trim()) { dispatch({ type: 'ADD_CATEGORY', payload: {title: newCatTitle} }); setNewCatTitle(''); playSound('pop'); } }}>יצירה</button>
                </div>
                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={(e) => { if (e.active.id !== e.over?.id) { dispatch({ type: 'REORDER_CATEGORIES', payload: { oldId: e.active.id, newId: e.over.id } }); }}}>
                    <SortableContext items={categories.map(c => c.id)} strategy={rectSortingStrategy}>
                        <div className="notes-grid">
                            {categories.map(cat => <SortableCategoryCard key={cat.id} cat={cat} setActiveCategory={setActiveCategory} dispatch={dispatch} />)}
                        </div>
                    </SortableContext>
                </DndContext>
            </div>
        );
    }

    const isFocus = activeCategory.id === 'FOCUS';
    const currentCat = isFocus ? { title: 'משימות פתוחות להיום', accentColor: '#ffb300', tasks: categories.flatMap(c => c.tasks.filter(t => !t.isCompleted).map(t => ({...t, cat: c}))).sort((a, b) => (b.priority === a.priority) ? 0 : b.priority ? 1 : -1) } : categories.find(c => c.id === activeCategory.id);
    if (!currentCat) { setActiveCategory(null); return null; }

    const displayTasks = zenMode ? currentCat.tasks.filter(t => !t.isCompleted) : currentCat.tasks;

    return (
        <div className="fullscreen-view slide-up-gpu">
            <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom: '15px'}}>
                <button className="btn-back" onClick={() => setActiveCategory(null)}>➔ חזור</button>
                {!isFocus && <button className={`action-btn ${zenMode ? 'btn-save' : ''}`} onClick={() => setZenMode(!zenMode)} title="מצב זן">👁️ {zenMode ? 'זן פעיל' : 'מצב זן'}</button>}
            </div>

            <h2 className="category-title-large" style={{color: currentCat.accentColor, textShadow: `0 0 15px ${currentCat.accentColor}66`}}>{currentCat.title}</h2>

            {!isFocus && (
                <div className="input-glow-box add-task-expanded">
                    <input value={newTaskText} onChange={e => setNewTaskText(e.target.value)} placeholder="משימה חדשה..." className="flex-1" />
                    <button className={`icon-btn priority-toggle ${isPriority ? 'active-priority' : ''}`} onClick={() => {setIsPriority(!isPriority); triggerVibrate(20);}} title="סמן כדחוף">🔥</button>
                    <input type="date" value={newTaskDate} onChange={e => setNewTaskDate(e.target.value)} className="date-input" />
                    <button className="neon-btn-primary" onClick={() => { if(newTaskText.trim()) { dispatch({ type: 'ADD_TASK', payload: { categoryId: currentCat.id, text: newTaskText, dueDate: newTaskDate, priority: isPriority } }); setNewTaskText(''); setNewTaskDate(''); setIsPriority(false); playSound('pop'); }}}>הוסף</button>
                </div>
            )}

            <ul className="tasks-list">
                {displayTasks.map(task => <TaskRow key={task.id} task={task} cat={task.cat || currentCat} dispatch={dispatch} isFocusMode={isFocus} />)}
            </ul>
        </div>
    );
}