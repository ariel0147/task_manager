export const getInitialState = () => {
    const saved = localStorage.getItem('myTasksData');
    return saved ? JSON.parse(saved) : [
        { id: '1', title: 'פיתוח אישי', accentColor: '#ff00ff', tasks: [{ id: 't1', text: 'לסיים את הפרויקט', isCompleted: false, subtasks: [] }] }
    ];
};

export function TaskReducer(state, action) {
    let newState;
    switch (action.type) {
        case 'REORDER_CATEGORIES':
            const oldIdx = state.findIndex(c => c.id === action.payload.oldId);
            const newIdx = state.findIndex(c => c.id === action.payload.newId);
            const arr = [...state];
            const [moved] = arr.splice(oldIdx, 1);
            arr.splice(newIdx, 0, moved);
            newState = arr;
            break;
        case 'ADD_CATEGORY':
            newState = [...state, { id: Date.now().toString(), title: action.payload.title, accentColor: action.payload.color || '#00e5ff', tasks: [] }];
            break;
        case 'EDIT_CATEGORY':
            newState = state.map(cat => cat.id === action.payload.categoryId ? { ...cat, title: action.payload.title, accentColor: action.payload.color } : cat);
            break;
        case 'DELETE_CATEGORY':
            newState = state.filter(cat => cat.id !== action.payload.categoryId);
            break;
        case 'ADD_TASK':
            newState = state.map(cat => cat.id === action.payload.categoryId ? { ...cat, tasks: [{ id: Date.now().toString(), text: action.payload.text, isCompleted: false, dueDate: action.payload.dueDate || '', priority: action.payload.priority, subtasks: [] }, ...cat.tasks] } : cat);
            break;
        case 'TOGGLE_TASK':
            newState = state.map(cat => {
                if (cat.id !== action.payload.categoryId) return cat;
                return { ...cat, tasks: cat.tasks.map(t => {
                        if (t.id !== action.payload.taskId) return t;
                        if (!t.isCompleted) {
                            const today = new Date().toDateString();
                            const lastDate = localStorage.getItem('streakDate');
                            let streak = parseInt(localStorage.getItem('streakCount') || '0');
                            if (lastDate !== today) {
                                const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
                                streak = (lastDate === yesterday.toDateString()) ? streak + 1 : 1;
                                localStorage.setItem('streakDate', today);
                                localStorage.setItem('streakCount', streak.toString());
                            }
                        }
                        return { ...t, isCompleted: !t.isCompleted };
                    })};
            });
            break;
        case 'EDIT_TASK':
            newState = state.map(cat => cat.id === action.payload.categoryId ? { ...cat, tasks: cat.tasks.map(t => t.id === action.payload.taskId ? { ...t, text: action.payload.text, dueDate: action.payload.dueDate, priority: action.payload.priority } : t) } : cat);
            break;
        case 'DELETE_TASK':
            newState = state.map(cat => cat.id === action.payload.categoryId ? { ...cat, tasks: cat.tasks.filter(t => t.id !== action.payload.taskId) } : cat);
            break;
        case 'ADD_SUBTASK':
            newState = state.map(cat => cat.id === action.payload.categoryId ? { ...cat, tasks: cat.tasks.map(t => t.id === action.payload.taskId ? { ...t, subtasks: [...(t.subtasks || []), { id: Date.now().toString(), text: action.payload.text, isCompleted: false }] } : t) } : cat);
            break;
        case 'TOGGLE_SUBTASK':
            newState = state.map(cat => cat.id === action.payload.categoryId ? { ...cat, tasks: cat.tasks.map(t => t.id === action.payload.taskId ? { ...t, subtasks: t.subtasks.map(st => st.id === action.payload.subtaskId ? { ...st, isCompleted: !st.isCompleted } : st) } : t) } : cat);
            break;
        case 'DELETE_SUBTASK':
            newState = state.map(cat => cat.id === action.payload.categoryId ? { ...cat, tasks: cat.tasks.map(t => t.id === action.payload.taskId ? { ...t, subtasks: t.subtasks.filter(st => st.id !== action.payload.subtaskId) } : t) } : cat);
            break;
        case 'IMPORT_DATA':
            newState = action.payload;
            break;
        default:
            return state;
    }
    localStorage.setItem('myTasksData', JSON.stringify(newState));
    return newState;
}