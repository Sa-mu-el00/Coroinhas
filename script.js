// ====================================================================================
// MODEL (Gestão de Dados das Escalas)
// ====================================================================================

const AppModel = {
    // Carrega escalas do Local Storage ou inicia com um array vazio
    schedules: JSON.parse(localStorage.getItem('santaClaraSchedules')) || [],
    
    // Salva o array de escalas no Local Storage
    saveSchedules() {
        localStorage.setItem('santaClaraSchedules', JSON.stringify(this.schedules));
    },
    
    // Adiciona uma nova escala
    addSchedule(scheduleItem) {
        this.schedules.push(scheduleItem);
        this.saveSchedules();
    },

    // Retorna as escalas para uma data específica (string AAAA-MM-DD)
    getSchedulesByDate(dateString) {
        return this.schedules
            .filter(item => item.data === dateString)
            .sort((a, b) => (a.horario > b.horario) ? 1 : -1); // Ordena por horário
    },
    
    // Retorna uma escala pelo seu ID
    getScheduleById(id) {
        return this.schedules.find(item => item.id === id);
    },

    // Atualiza uma escala existente
    updateSchedule(updatedItem) {
        const index = this.schedules.findIndex(item => item.id === updatedItem.id);
        if (index !== -1) {
            this.schedules[index] = { ...this.schedules[index], ...updatedItem };
            this.saveSchedules();
            return true;
        }
        return false;
    },

    // Remove uma escala pelo seu ID
    deleteSchedule(id) {
        this.schedules = this.schedules.filter(item => item.id !== id);
        this.saveSchedules();
    },

    // Verifica se há escalas em um determinado mês/ano para marcar no calendário
    hasScheduleForDay(year, month, day) {
        const checkDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        return this.schedules.some(item => item.data === checkDate);
    }
};

// ====================================================================================
// UTILS (Funções de Ajuda) - Assumidas como globais
// ====================================================================================
// Nota: AppUtils (showToast e generateId) foi redefinido no missa-admin.html para isolamento. 
// Para o index.html, ele deve estar disponível. Usarei uma definição simples aqui para garantir.

const AppUtils = {
    formatLiveDate(date) {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        const formatted = date.toLocaleDateString('pt-BR', options);
        return formatted.charAt(0).toUpperCase() + formatted.slice(1);
    },
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substring(2);
    },
    isDateInTheFuture(dateString, timeString = '00:00') {
        const inputDateTime = new Date(`${dateString}T${timeString}:00`);
        const now = new Date();
        const inputTimeMs = inputDateTime.getTime();
        const nowMs = now.getTime() - (now.getTime() % 60000); 
        return inputTimeMs >= nowMs;
    },
    showToast(message, type = 'success') {
        const toast = document.getElementById('app-toast');
        if (!toast) return; 
        toast.textContent = message;
        toast.className = 'app-toast'; 
        setTimeout(() => {
            toast.className = `app-toast show ${type}`;
        }, 10);
        setTimeout(() => {
            toast.className = toast.className.replace("show", "");
        }, 3000);
    }
};


// ====================================================================================
// VIEW (Manipulação da Interface das Escalas)
// ====================================================================================

const AppView = {
    currentDate: new Date(), 
    selectedDay: new Date().toISOString().split('T')[0],
    editModal: document.getElementById('edit-modal'),
    
    initLiveDateTime() {
        const timeElement = document.getElementById('live-time');
        const dateElement = document.getElementById('live-date');

        function update() {
            const now = new Date();
            timeElement.textContent = now.toLocaleTimeString('pt-BR', { hour12: false });
            dateElement.textContent = AppUtils.formatLiveDate(now);
        }

        update();
        setInterval(update, 1000); 
    },
    
    updateFormDateInput() {
        const dateInput = document.getElementById('data');
        if (dateInput) {
            dateInput.value = this.selectedDay;
        }
    },

    // NOVO: Preenche os dropdowns de Local no formulário e no filtro
    populateLocalOptions() {
        // Assume que MissaModel está disponível globalmente após carregar missa-controller.js
        if (typeof MissaModel === 'undefined') return;

        const locaisUnicos = MissaModel.getUniqueLocals();
        
        // Elementos a serem preenchidos
        const selectors = [
            document.getElementById('local'),
            document.getElementById('edit-local'),
            document.getElementById('filter-local')
        ];

        selectors.forEach(select => {
            if (!select) return;

            // Salva o valor atual para tentar restaurar após o refresh
            const selectedValue = select.value;

            // Limpa as opções (mantendo o placeholder desabilitado)
            select.innerHTML = '';
            
            // Opções do Formulário e Edição
            if (select.id !== 'filter-local') {
                select.innerHTML += '<option value="" disabled selected>Selecione o Local</option>';
            } else {
                // Opção do Filtro
                select.innerHTML += '<option value="all" selected>Todos os Locais</option>';
            }
            
            // Adiciona as opções dinamicamente
            locaisUnicos.forEach(local => {
                select.innerHTML += `<option value="${local}">${local}</option>`;
            });

            // Tenta restaurar a seleção
            if (selectedValue) {
                select.value = selectedValue;
            }
        });
    },

    renderCalendar() {
        // ... (lógica de renderização do calendário) ...
        const calendarGrid = document.getElementById('calendar-view');
        const monthHeader = document.getElementById('calendar-month-header');
        if (!calendarGrid || !monthHeader) return;
        
        calendarGrid.innerHTML = '';
        
        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth(); 
        
        monthHeader.textContent = this.currentDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }).toUpperCase();
        
        const firstDayOfMonth = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        
        const dayNames = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
        dayNames.forEach(day => {
            const header = document.createElement('div');
            header.className = 'day-header';
            header.textContent = day;
            calendarGrid.appendChild(header);
        });
        
        for (let i = 0; i < firstDayOfMonth; i++) {
            calendarGrid.appendChild(document.createElement('div'));
        }

        const todayString = new Date().toISOString().split('T')[0];
        
        for (let day = 1; day <= daysInMonth; day++) {
            const dayElement = document.createElement('div');
            dayElement.textContent = day;
            
            const dateString = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            dayElement.dataset.date = dateString;

            dayElement.className = 'calendar-day';
            if (dateString === todayString) {
                dayElement.classList.add('current-day');
            }
            if (dateString === this.selectedDay) {
                dayElement.classList.add('selected-day');
            }

            if (AppModel.hasScheduleForDay(year, month, day)) {
                const dot = document.createElement('div');
                dot.className = 'schedule-dot';
                dayElement.appendChild(dot);
            }

            dayElement.addEventListener('click', () => AppController.handleDaySelection(dateString));

            calendarGrid.appendChild(dayElement);
        }
        
        // Usa os filtros atuais ao renderizar a lista
        const local = document.getElementById('filter-local')?.value || 'all';
        const horario = document.getElementById('filter-horario')?.value || '';

        this.renderScheduleList(this.selectedDay, local, horario);
    },

    renderScheduleList(dateString, filterLocal = 'all', filterHorario = '') {
        const output = document.getElementById('schedule-output');
        
        let filteredSchedules = AppModel.getSchedulesByDate(dateString);

        // 1. Aplica o filtro de Local
        if (filterLocal !== 'all') {
            filteredSchedules = filteredSchedules.filter(item => item.local === filterLocal);
        }

        // 2. Aplica o filtro de Horário (checa se o horário da escala COMEÇA com o horário filtrado)
        if (filterHorario) {
            filteredSchedules = filteredSchedules.filter(item => item.horario.startsWith(filterHorario));
        }
        
        const schedules = filteredSchedules; 

        // Atualiza a data selecionada no título do card
        const dateObj = new Date(dateString + 'T00:00:00');
        const selectedDateFormatted = dateObj.toLocaleDateString('pt-BR', { 
            weekday: 'long', day: 'numeric', month: 'long' 
        });
        const titleElement = document.querySelector('.schedule-list-section .card-title');
        if (titleElement) {
             titleElement.innerHTML = `<i class="fas fa-list-alt"></i> Escalas Agendadas para <strong style="color:var(--color-text-light);">${selectedDateFormatted}</strong>`;
        }
        
        output.innerHTML = '';

        if (schedules.length === 0) {
            output.innerHTML = '<p class="placeholder-text">Nenhuma escala agendada para este dia com os filtros aplicados.</p>';
            return;
        }
        
        schedules.forEach(item => {
            const itemElement = document.createElement('div');
            itemElement.className = 'schedule-item';
            
            itemElement.innerHTML = `
                <div class="schedule-details">
                    <strong>${item.horario}</strong>
                    <span><i class="fas fa-user-circle"></i> ${item.nome}</span>
                    <span><i class="fas fa-cross"></i> Função: **${item.funcao}**</span>
                    <span><i class="fas fa-map-marker-alt"></i> Local: ${item.local}</span>
                </div>
                <div class="schedule-actions">
                    <button class="edit-btn" data-id="${item.id}" title="Editar Escala">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="delete-btn" data-id="${item.id}" title="Excluir Escala">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            `;
            
            itemElement.querySelector('.delete-btn').addEventListener('click', (e) => {
                AppController.handleDelete(e.currentTarget.dataset.id);
            });
            
            itemElement.querySelector('.edit-btn').addEventListener('click', (e) => {
                AppController.openEditModal(e.currentTarget.dataset.id);
            });

            output.appendChild(itemElement);
        });
    },
    
    openModal(scheduleItem) {
        if (!this.editModal) return;

        document.getElementById('edit-id').value = scheduleItem.id;
        document.getElementById('edit-nome').value = scheduleItem.nome;
        document.getElementById('edit-funcao').value = scheduleItem.funcao;
        
        // AQUI: Chama a função de popular para garantir que o dropdown edit-local esteja atualizado
        AppView.populateLocalOptions(); 
        document.getElementById('edit-local').value = scheduleItem.local;

        document.getElementById('edit-data').value = scheduleItem.data;
        document.getElementById('edit-horario').value = scheduleItem.horario;
        
        this.editModal.style.display = "block";
    },

    closeModal() {
        if (AppView.editModal) {
            AppView.editModal.style.display = "none";
        }
    }
};

// ====================================================================================
// CONTROLLER (Manipulação de Eventos e Lógica das Escalas)
// ====================================================================================

const AppController = {
    
    init() {
        AppView.initLiveDateTime();
        
        // NOVO: Popula os dropdowns de local antes de renderizar o resto
        AppView.populateLocalOptions();
        
        AppView.selectedDay = new Date().toISOString().split('T')[0]; 
        AppView.renderCalendar();
        AppView.updateFormDateInput();

        // 1. Listeners do Formulário de Agendamento
        const scheduleForm = document.getElementById('schedule-form');
        if (scheduleForm) {
            scheduleForm.addEventListener('submit', this.handleFormSubmit);
        }
        
        // 2. Listeners de Navegação do Calendário
        const prevMonthBtn = document.getElementById('prev-month');
        const nextMonthBtn = document.getElementById('next-month');
        if (prevMonthBtn && nextMonthBtn) {
            prevMonthBtn.addEventListener('click', () => this.goToMonth(-1));
            nextMonthBtn.addEventListener('click', () => this.goToMonth(1));
        }

        // 3. Listeners do Modal de Edição (mantidos)
        const editForm = document.getElementById('edit-form');
        const closeBtn = document.querySelector('#edit-modal .close-btn');

        if (editForm) {
            editForm.addEventListener('submit', this.handleEditSubmit);
        }
        
        if (closeBtn) {
            closeBtn.addEventListener('click', AppView.closeModal);
        }
        
        window.addEventListener('click', (e) => {
            if (e.target === AppView.editModal) {
                AppView.closeModal();
            }
        });
        
        // 4. Listeners de Filtro
        const filterLocal = document.getElementById('filter-local');
        const filterHorario = document.getElementById('filter-horario');
        
        if (filterLocal) {
            filterLocal.addEventListener('change', this.handleFilterChange);
        }
        if (filterHorario) {
            filterHorario.addEventListener('input', this.handleFilterChange); 
        }
    },

    // ... (restante das funções do Controller mantidas)
    goToMonth(offset) {
        const currentMonth = AppView.currentDate.getMonth();
        AppView.currentDate.setMonth(currentMonth + offset);
        AppView.renderCalendar();
    },

    handleFilterChange() {
        const local = document.getElementById('filter-local').value;
        const horario = document.getElementById('filter-horario').value;
        
        AppView.renderScheduleList(AppView.selectedDay, local, horario);
    },

    handleFormSubmit(e) {
        e.preventDefault();
        
        const nome = document.getElementById('nome').value.trim();
        const funcao = document.getElementById('funcao').value;
        const local = document.getElementById('local').value;
        const data = document.getElementById('data').value;
        const horario = document.getElementById('horario').value;

        if (!nome || !funcao || !local || !data || !horario) {
            AppUtils.showToast("Erro: Por favor, preencha todos os campos do agendamento.", 'error');
            return;
        }
        
        if (!AppUtils.isDateInTheFuture(data, horario)) {
            AppUtils.showToast("Erro: Não é possível agendar escalas para datas ou horários passados.", 'error');
            return;
        }

        const newSchedule = {
            id: AppUtils.generateId(),
            nome,
            funcao,
            local,
            data,
            horario,
            timestamp: Date.now()
        };

        AppModel.addSchedule(newSchedule);
        
        document.getElementById('schedule-form').reset();
        AppView.selectedDay = data; 
        AppView.renderCalendar(); 
        AppView.updateFormDateInput();
        
        AppUtils.showToast(`Escala de ${nome} (${funcao}) agendada com sucesso!`, 'success');
    },
    
    handleDaySelection(dateString) {
        document.querySelectorAll('.calendar-day').forEach(day => {
            day.classList.remove('selected-day');
        });
        
        const selectedElement = document.querySelector(`.calendar-day[data-date="${dateString}"]`);
        if (selectedElement) {
            selectedElement.classList.add('selected-day');
        }
        
        AppView.selectedDay = dateString;
        AppView.updateFormDateInput(); 
        
        const local = document.getElementById('filter-local').value;
        const horario = document.getElementById('filter-horario').value;
        AppView.renderScheduleList(dateString, local, horario);
    },

    openEditModal(id) {
        const schedule = AppModel.getScheduleById(id);
        if (schedule) {
            AppView.openModal(schedule);
        } else {
            AppUtils.showToast("Erro: Escala não encontrada.", 'error');
        }
    },
    
    handleEditSubmit(e) {
        e.preventDefault();
        
        const id = document.getElementById('edit-id').value;
        const nome = document.getElementById('edit-nome').value.trim();
        const funcao = document.getElementById('edit-funcao').value;
        const local = document.getElementById('edit-local').value;
        const data = document.getElementById('edit-data').value;
        const horario = document.getElementById('edit-horario').value;

        if (!nome || !funcao || !local || !data || !horario) {
            AppUtils.showToast("Erro: Por favor, preencha todos os campos da edição.", 'error');
            return;
        }
        
        if (!AppUtils.isDateInTheFuture(data, horario)) {
            AppUtils.showToast("Erro: Não é possível reagendar para datas ou horários passados.", 'error');
            return;
        }

        const updatedSchedule = { id, nome, funcao, local, data, horario };
        
        if (AppModel.updateSchedule(updatedSchedule)) {
            AppView.closeModal();
            
            if (updatedSchedule.data !== AppView.selectedDay) {
                 AppView.selectedDay = updatedSchedule.data;
            }
            
            AppView.renderCalendar(); 
            AppUtils.showToast(`Escala de ${nome} atualizada com sucesso!`, 'success');
        } else {
            AppUtils.showToast("Erro ao salvar atualização.", 'error');
        }
    },
    
    handleDelete(id) {
        if (confirm("Tem certeza que deseja remover esta escala?")) {
            AppModel.deleteSchedule(id);
            AppView.renderCalendar();
            AppUtils.showToast("Escala removida com sucesso.", 'error');
        }
    }
};


document.addEventListener('DOMContentLoaded', () => {
    AppController.init();
});