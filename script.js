document.addEventListener('DOMContentLoaded', () => {
    // ---- DOM Elements ----
    const book = document.getElementById('book');
    const openBtn = document.getElementById('open-btn');
    const taskForm = document.getElementById('task-form');
    const taskInput = document.getElementById('task-input');
    const taskList = document.getElementById('task-list');
    const tabs = document.querySelectorAll('.tab');
    const categoryTitle = document.getElementById('category-title');
    const frontLabel = document.querySelector('.front-cover .label');
    const prevPageBtn = document.getElementById('prev-page');
    const nextPageBtn = document.getElementById('next-page');
    const pageInfo = document.getElementById('page-info');

    // ---- Audio Effects ----
    // Using simple UI sounds from a public CDN (freesound or standard html5 audio)
    // As placeholder, we'll try to play them, but catch errors to prevent console spam
    const swooshSound = new Audio('https://cdn.pixabay.com/download/audio/2022/03/15/audio_245e33dff1.mp3?filename=page-flip-01a-81010.mp3'); 
    const scribbleSound = new Audio('https://cdn.pixabay.com/download/audio/2022/03/24/audio_dc39561b36.mp3?filename=pencil-scribble-2-94709.mp3');
    swooshSound.volume = 0.5;
    scribbleSound.volume = 0.3;

    function playSound(audio) {
        try {
            audio.currentTime = 0;
            audio.play().catch(e => { /* Ignore autoplay blocks */ });
        } catch (e) {}
    }

    // ---- Global State ----
    let currentCategory = 'Work';
    let currentPage = 1;
    const tasksPerPage = 5;

    let tasks = JSON.parse(localStorage.getItem('taskbook_tasks')) || [
        { id: '1', text: 'Complete UI Design', completed: true, category: 'Work' },
        { id: '2', text: 'Fix Bugs', completed: true, category: 'Work' },
        { id: '3', text: 'API Integration', completed: false, category: 'Work' },
        { id: '4', text: 'Testing', completed: false, category: 'Work' },
        { id: '5', text: 'Deploy Project', completed: false, category: 'Work' },
        { id: '6', text: 'Buy Groceries', completed: false, category: 'Personal' }
    ];

    // Drag State
    let draggedTaskId = null;

    // ---- Event Listeners ----
    openBtn.addEventListener('click', () => {
        const isOpen = book.classList.toggle('open');
        playSound(swooshSound);
        if (isOpen) {
            openBtn.innerHTML = `Close Notebook <span class="icon">↙</span>`;
        } else {
            openBtn.innerHTML = `Open Notebook <span class="icon">➔</span>`;
        }
    });

    taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = taskInput.value.trim();
        if(!text) return;

        const newTask = {
            id: Date.now().toString(),
            text: text,
            completed: false,
            category: currentCategory
        };

        tasks.push(newTask);
        saveTasks();
        
        // Go to last page of current category
        const categoryTasks = tasks.filter(t => t.category === currentCategory);
        currentPage = Math.ceil(categoryTasks.length / tasksPerPage) || 1;
        
        renderTasks(newTask.id);
        
        taskInput.value = '';
        
        if (!book.classList.contains('open')) {
            book.classList.add('open');
            playSound(swooshSound);
            openBtn.innerHTML = `Close Notebook <span class="icon">↙</span>`;
        }
    });

    tabs.forEach(tab => {
        tab.addEventListener('click', (e) => {
            const cat = e.target.getAttribute('data-category');
            if (cat && cat !== currentCategory) {
                currentCategory = cat;
                currentPage = 1;
                categoryTitle.textContent = cat + ' Tasks';
                renderTasks();
            }
        });
    });

    prevPageBtn.addEventListener('click', () => {
        if (currentPage > 1) {
            currentPage--;
            renderTasks();
            playSound(swooshSound);
        }
    });

    nextPageBtn.addEventListener('click', () => {
        const maxPages = Math.ceil(tasks.filter(t => t.category === currentCategory).length / tasksPerPage);
        if (currentPage < maxPages) {
            currentPage++;
            renderTasks();
            playSound(swooshSound);
        }
    });

    // ---- Edit Category & Labels ----
    let savedLabel = localStorage.getItem('taskbook_label');
    if (savedLabel) {
        frontLabel.textContent = savedLabel;
    }

    frontLabel.addEventListener('blur', (e) => {
        let newText = e.target.textContent.trim();
        if (newText) {
            localStorage.setItem('taskbook_label', newText);
        } else {
            e.target.textContent = 'TO-DO LIST';
            localStorage.removeItem('taskbook_label');
        }
    });

    frontLabel.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            frontLabel.blur();
        }
    });

    categoryTitle.addEventListener('blur', (e) => {
        let newTitle = e.target.textContent.trim();
        if (!newTitle) {
            e.target.textContent = currentCategory + ' Tasks';
            return;
        }
        
        let newCategory = newTitle;
        if (newCategory.toLowerCase().endsWith(' tasks')) {
            newCategory = newCategory.substring(0, newCategory.length - 6).trim();
        }

        if (newCategory && newCategory !== currentCategory) {
            // Update tasks array
            tasks.forEach(t => {
                if (t.category === currentCategory) {
                    t.category = newCategory;
                }
            });
            
            // Update active tab data
            tabs.forEach(tab => {
                if (tab.getAttribute('data-category') === currentCategory) {
                    tab.setAttribute('data-category', newCategory);
                    tab.setAttribute('title', newCategory);
                    tab.setAttribute('aria-label', newCategory + ' Tasks');
                }
            });

            currentCategory = newCategory;
            saveTasks();
            renderTasks();
        }
    });

    categoryTitle.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            categoryTitle.blur();
        }
    });

    // ---- Core Functions ----
    function saveTasks() {
        localStorage.setItem('taskbook_tasks', JSON.stringify(tasks));
    }

    function toggleTask(id, taskElement) {
        const task = tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            saveTasks();
            
            // Toggle class directly instead of re-rendering everything
            if (task.completed) {
                taskElement.classList.add('completed');
                playSound(scribbleSound);
            } else {
                taskElement.classList.remove('completed');
            }
        }
    }

    function deleteTask(id, taskElement) {
        taskElement.classList.add('task-exit');
        setTimeout(() => {
            tasks = tasks.filter(t => t.id !== id);
            saveTasks();
            // Adjust pagination if necessary
            const categoryTasks = tasks.filter(t => t.category === currentCategory);
            const maxPages = Math.ceil(categoryTasks.length / tasksPerPage) || 1;
            if (currentPage > maxPages) currentPage = maxPages;
            
            renderTasks();
        }, 300);
    }

    function handleDragStart(e, id) {
        draggedTaskId = id;
        e.target.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        // Hide ghost image to avoid messy default drag UI
        // e.dataTransfer.setDragImage(new Image(), 0, 0); 
    }

    function handleDragOver(e, id) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        const item = e.currentTarget;
        item.classList.add('drag-over');
    }

    function handleDragLeave(e) {
        e.currentTarget.classList.remove('drag-over');
    }

    function handleDrop(e, targetId) {
        e.stopPropagation();
        e.currentTarget.classList.remove('drag-over');
        
        if (draggedTaskId && draggedTaskId !== targetId) {
            const dragIndex = tasks.findIndex(t => t.id === draggedTaskId);
            const targetIndex = tasks.findIndex(t => t.id === targetId);
            
            if (dragIndex > -1 && targetIndex > -1) {
                // Swap or reorder
                const item = tasks.splice(dragIndex, 1)[0];
                tasks.splice(targetIndex, 0, item);
                saveTasks();
                renderTasks();
            }
        }
        draggedTaskId = null;
    }

    function handleDragEnd(e) {
        e.target.classList.remove('dragging');
        document.querySelectorAll('.task-item').forEach(el => el.classList.remove('drag-over'));
    }

    function renderTasks(newTaskId = null) {
        // Filter and Paginate
        const categoryTasks = tasks.filter(t => t.category === currentCategory);
        const totalPages = Math.ceil(categoryTasks.length / tasksPerPage) || 1;
        
        if (currentPage > totalPages) currentPage = totalPages;
        
        const startIdx = (currentPage - 1) * tasksPerPage;
        const visibleTasks = categoryTasks.slice(startIdx, startIdx + tasksPerPage);

        // Update UI
        pageInfo.textContent = `${currentPage} / ${totalPages}`;
        prevPageBtn.disabled = currentPage === 1;
        nextPageBtn.disabled = currentPage === totalPages;

        taskList.innerHTML = '';
        visibleTasks.forEach(task => {
            const el = document.createElement('div');
            el.className = `task-item ${task.completed ? 'completed' : ''}`;
            el.draggable = true;
            
            if (task.id === newTaskId) {
                el.classList.add('task-enter');
            }
            
            el.innerHTML = `
                <div class="checkbox"></div>
                <div class="task-text">${escapeHTML(task.text)}</div>
                <button class="delete-btn" aria-label="Delete Task">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                </button>
            `;
            
            // Events
            const checkbox = el.querySelector('.checkbox');
            const taskText = el.querySelector('.task-text');
            const deleteBtn = el.querySelector('.delete-btn');
            
            const toggleHandler = () => toggleTask(task.id, el);
            checkbox.addEventListener('click', toggleHandler);
            taskText.addEventListener('click', toggleHandler);
            
            deleteBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                deleteTask(task.id, el);
            });

            // Drag Events
            el.addEventListener('dragstart', (e) => handleDragStart(e, task.id));
            el.addEventListener('dragover', (e) => handleDragOver(e, task.id));
            el.addEventListener('dragleave', handleDragLeave);
            el.addEventListener('drop', (e) => handleDrop(e, task.id));
            el.addEventListener('dragend', handleDragEnd);
            
            taskList.appendChild(el);
        });

        // Update tabs active state visually
        tabs.forEach(tab => {
            if (tab.getAttribute('data-category') === currentCategory) {
                tab.classList.add('active');
            } else {
                tab.classList.remove('active');
            }
        });
    }

    function escapeHTML(str) {
        return str.replace(/[&<>'"]/g, 
            tag => ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                "'": '&#39;',
                '"': '&quot;'
            }[tag] || tag)
        );
    }

    // ---- Physics-based Mouse Tracking & Animations ----
    let mouseX = 0;
    let mouseY = 0;
    
    // Smooth interpolation targets
    let currentRotX = 15;
    let currentRotY = -15;
    let currentTransX = 0;
    let currentTransY = 0;
    let currentScale = 1;
    
    let isHoveringBook = false;

    book.addEventListener('mouseenter', () => { isHoveringBook = true; });
    book.addEventListener('mouseleave', () => { isHoveringBook = false; });
    
    document.addEventListener('mousemove', (e) => {
        mouseX = (e.clientX / window.innerWidth) - 0.5;
        mouseY = (e.clientY / window.innerHeight) - 0.5;
    });

    function renderLoop() {
        if (window.innerWidth > 1000) {
            const isOpen = book.classList.contains('open');
            
            let targetRotX, targetRotY, targetTransX, targetTransY, targetScale;

            if (isOpen) {
                targetRotX = 5 - (mouseY * 10);
                targetRotY = (mouseX * 10);
                targetTransX = 150;
                targetTransY = 0;
                targetScale = 1;
            } else {
                targetRotX = 15 - (mouseY * 20);
                targetRotY = -15 + (mouseX * 20);
                targetTransX = 0;
                
                if (isHoveringBook) {
                    targetTransY = -20;
                    targetScale = 1.05;
                } else {
                    targetTransY = Math.sin(Date.now() / 1000) * 5 - 5; // gentle float
                    targetScale = 1;
                }
            }

            // Smoothly interpolate towards target (lerp)
            currentRotX += (targetRotX - currentRotX) * 0.08;
            currentRotY += (targetRotY - currentRotY) * 0.08;
            currentTransX += (targetTransX - currentTransX) * 0.06;
            currentTransY += (targetTransY - currentTransY) * 0.1;
            currentScale += (targetScale - currentScale) * 0.1;

            book.style.transform = `rotateX(${currentRotX}deg) rotateY(${currentRotY}deg) translateX(${currentTransX}px) translateY(${currentTransY}px) scale(${currentScale})`;
        } else {
            // Static transform for mobile
            if (book.classList.contains('open')) {
                book.style.transform = `rotateX(15deg) rotateY(0deg) translateX(0px)`;
            } else {
                book.style.transform = `rotateX(15deg) rotateY(-15deg)`;
            }
        }
        
        requestAnimationFrame(renderLoop);
    }

    // Init
    renderTasks();
    renderLoop();
});
