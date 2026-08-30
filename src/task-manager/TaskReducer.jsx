export const getInitialState = () => {
    const saved = localStorage.getItem('myTasksData');
    return saved ? JSON.parse(saved) : [
        { id: '1', title: 'פיתוח אישי', accentColor: '#ff00ff', tasks: [{ id: 't1', text: 'לנסות את הטאפ הכפול!', isCompleted: false, dueDate: '', priority: true }] }
    ];
};

export function TaskReducer(state, action) {
    let newState;
    switch (action.type) {
        case 'ADD_CATEGORY':
            newState = [...state, { id: Date.now().toString(), title: action.payload.title, accentColor: action.payload.color || '#00e5ff', tasks: [] }];
            break;
        case 'EDIT_CATEGORY':
            newState = state.map(cat => cat.id === action.payload.categoryId
                ? { ...cat, title: action.payload.title, accentColor: action.payload.color } : cat);
            break;
        case 'ADD_TASK':
            newState = state.map(cat => cat.id === action.payload.categoryId
                ? { ...cat, tasks: [{ id: Date.now().toString(), text: action.payload.text, isCompleted: false, dueDate: action.payload.dueDate || '', priority: action.payload.priority }, ...cat.tasks] } : cat);
            break;
        case 'TOGGLE_TASK':
            newState = state.map(cat => cat.id === action.payload.categoryId
                ? { ...cat, tasks: cat.tasks.map(t => t.id === action.payload.taskId ? { ...t, isCompleted: !t.isCompleted } : t) } : cat);
            break;
        case 'EDIT_TASK':
            newState = state.map(cat => cat.id === action.payload.categoryId
                ? { ...cat, tasks: cat.tasks.map(t => t.id === action.payload.taskId ? { ...t, text: action.payload.text, dueDate: action.payload.dueDate, priority: action.payload.priority } : t) } : cat);
            break;
        case 'DELETE_TASK':
            newState = state.map(cat => cat.id === action.payload.categoryId
                ? { ...cat, tasks: cat.tasks.filter(t => t.id !== action.payload.taskId) } : cat);
            break;
        case 'DELETE_CATEGORY':
            newState = state.filter(cat => cat.id !== action.payload.categoryId);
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