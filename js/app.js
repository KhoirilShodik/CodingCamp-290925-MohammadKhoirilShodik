// js/app.js - enhanced functionality

// --- DOM Elements ---
const form = document.getElementById('todo-form');
const todoInput = document.getElementById('todo-input');
const dateInput = document.getElementById('date-input');
const validationMsg = document.getElementById('validation-msg');
const listEl = document.getElementById('todo-list');
const searchInput = document.getElementById('search-input');
const dateFilter = document.getElementById('date-filter');
const deleteAllBtn = document.getElementById('delete-all');
const filterToggleBtn = document.getElementById('filter-toggle'); // Added for completeness if needed later

// modal elements
const modal = document.getElementById('modal');
const editForm = document.getElementById('edit-form');
const editText = document.getElementById('edit-text');
const editDate = document.getElementById('edit-date');
const cancelEdit = document.getElementById('cancel-edit');


// --- State and Constants ---
const LS_KEY = 'todo-list-app'; // Key for localStorage
let todos = [];
let editId = null;


// --- Utility Functions ---
function todayYMD(){
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth()+1).padStart(2,'0');
    const day = String(d.getDate()).padStart(2,'0');
    return `${y}-${m}-${day}`;
}

function escapeHtml(s){ 
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); 
}

// --- Local Storage Operations ---
function loadTodos(){
    try{ 
        todos = JSON.parse(localStorage.getItem(LS_KEY)) || []; 
    }catch(e){ 
        console.error("Failed to load todos from localStorage:", e);
        todos = []; 
    }
}
function saveTodos(){ 
    localStorage.setItem(LS_KEY, JSON.stringify(todos)); 
}

// --- Main Render Function ---
function render(){
    const q = (searchInput?.value || '').trim().toLowerCase();
    const filter = dateFilter?.value || 'all';
    listEl.innerHTML = '';


    let filtered = todos.slice();
    if(q) filtered = filtered.filter(t => t.text.toLowerCase().includes(q));


    const today = todayYMD();
    
    // Filtering logic
    if(filter === 'today') filtered = filtered.filter(t => t.date === today);
    if(filter === 'upcoming') filtered = filtered.filter(t => t.date > today);
    if(filter === 'past') filtered = filtered.filter(t => t.date < today);


    if(filtered.length === 0){
        const li = document.createElement('li'); 
        li.className='empty'; 
        li.textContent='No task found'; 
        listEl.appendChild(li); 
        return;
    }


    filtered.sort((a,b) => a.date.localeCompare(b.date) || a.text.localeCompare(b.text));


    for(const t of filtered){
        const li = document.createElement('li');
        li.dataset.id = t.id; // Add data-id to the list item for easier targeting if needed
        li.innerHTML = `
            <div class="task ${t.completed ? 'done' : ''}">${escapeHtml(t.text)}</div>
            <div class="due">${t.date}</div>
            <div class="status">${t.completed ? 'Done' : 'Pending'}</div>
            <div class="todo-actions">
                <button class="btn-small" data-id="${t.id}" data-action="toggle">${t.completed ? 'Undo' : 'Done'}</button>
                <button class="btn-small" data-id="${t.id}" data-action="edit">Edit</button>
                <button class="btn-delete-row" data-id="${t.id}" data-action="delete">Delete</button>
            </div>
        `;
        listEl.appendChild(li);
    }
}


// --- CRUD Operations ---
function addTodo(text, date){
    const newTodo = {
        id: Date.now().toString(), // Using current timestamp as unique ID
        text: text,
        date: date,
        completed: false
    };
    todos.push(newTodo);
    saveTodos();
    render();
}

function toggleTodo(id){
    const todo = todos.find(t => t.id === id);
    if(todo){
        todo.completed = !todo.completed;
        saveTodos();
        render();
    }
}

function deleteTodo(id){
    todos = todos.filter(t => t.id !== id);
    saveTodos();
    render();
}

function openEditModal(id){
    const todo = todos.find(t => t.id === id);
    if(todo){
        editId = id;
        editText.value = todo.text;
        editDate.value = todo.date;
        modal.setAttribute('aria-hidden', 'false');
    }
}

function closeEditModal(){
    editId = null;
    modal.setAttribute('aria-hidden', 'true');
    editText.value = '';
    editDate.value = '';
}

function saveEdit(e){
    e.preventDefault();
    const newText = editText.value.trim();
    const newDate = editDate.value;
    
    if(!newText || !newDate){
        alert('Text and Date cannot be empty.'); // Simple alert for modal validation
        return;
    }

    if(newDate < todayYMD()){
        alert('Tanggal tidak boleh di masa lalu.');
        return;
    }

    const todo = todos.find(t => t.id === editId);
    if(todo){
        todo.text = newText;
        todo.date = newDate;
        saveTodos();
        render();
        closeEditModal();
    }
}

function handleDeleteAll(){
    if(confirm("Apakah Anda yakin ingin menghapus semua tugas? Aksi ini tidak dapat dibatalkan.")){
        todos = [];
        saveTodos();
        render();
    }
}

// --- Event Listeners ---
// Add Todo Handler
form.addEventListener('submit', (e) => {
    e.preventDefault(); 
    validationMsg.textContent = '';
    
    const text = todoInput.value.trim();
    const date = dateInput.value;
    const today = todayYMD();

    if(!text){ 
        validationMsg.textContent = 'To-Do tidak boleh kosong.'; 
        todoInput.focus(); 
        return; 
    }
    if(!date){ 
        validationMsg.textContent = 'Pilih tanggal.'; 
        dateInput.focus(); 
        return; 
    }
    // Corrected the date validation in the original code, but kept it as it's a UX decision
    if(date < today){ 
        validationMsg.textContent = 'Tanggal tidak boleh di masa lalu.'; 
        dateInput.focus(); 
        return; 
    }
    
    addTodo(text, date);

    // Clear form inputs
    todoInput.value = '';
    dateInput.value = today; // Reset date to today or just clear it based on preference
});

// Event Delegation for Todo Actions (Toggle, Edit, Delete)
listEl.addEventListener('click', (e) => {
    const target = e.target;
    const action = target.dataset.action;
    const id = target.dataset.id;

    if(!action || !id) return;

    if(action === 'toggle'){
        toggleTodo(id);
    } else if(action === 'edit'){
        openEditModal(id);
    } else if(action === 'delete'){
        deleteTodo(id);
    }
});

// Search and Filter Handlers (triggers render)
searchInput.addEventListener('input', render);
dateFilter.addEventListener('change', render);

// Delete All Handler
deleteAllBtn.addEventListener('click', handleDeleteAll);

// Edit Modal Handlers
editForm.addEventListener('submit', saveEdit);
cancelEdit.addEventListener('click', closeEditModal);

// Initial Load and Render
loadTodos();
dateInput.value = todayYMD(); // Set default date input to today
render();