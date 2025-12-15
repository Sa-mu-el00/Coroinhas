// ====================================================================================
// MISSA MODEL (Gestão de Dados dos Horários Fixos de Missa)
// ====================================================================================

const MissaModel = {
    // Carrega horários do Local Storage ou inicia com horários padrão
    missas: JSON.parse(localStorage.getItem('santaClaraMissas')) || [
        { id: '1', local: 'Matriz Santa Clara', diaSemana: 'Domingo', horario: '08:00', timestamp: 1700000000001 },
        { id: '2', local: 'Matriz Santa Clara', diaSemana: 'Domingo', horario: '19:00', timestamp: 1700000000002 },
        { id: '3', local: 'Capela Imaculada Conceição', diaSemana: 'Sábado', horario: '17:00', timestamp: 1700000000003 },
        { id: '4', local: 'Capela São José Operário', diaSemana: 'Quarta-feira', horario: '19:30', timestamp: 1700000000004 },
    ],
    
    // Lista de locais/capelas possíveis
    locais: [
        'Matriz Santa Clara', 
        'Capela Imaculada Conceição', 
        'Capela São José Operário', 
        'Capela Nossa Senhora da Glória'
    ],

    // Lista de dias da semana
    diasSemana: ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'],
    
    saveMissas() {
        // Ordena por dia da semana e depois por horário
        this.missas.sort((a, b) => {
            const indexA = this.diasSemana.indexOf(a.diaSemana);
            const indexB = this.diasSemana.indexOf(b.diaSemana);
            if (indexA !== indexB) return indexA - indexB;
            return a.horario.localeCompare(b.horario);
        });
        localStorage.setItem('santaClaraMissas', JSON.stringify(this.missas));
    },

    addMissa(missa) {
        missa.timestamp = Date.now();
        this.missas.push(missa);
        this.saveMissas();
    },

    getMissaById(id) {
        return this.missas.find(missa => missa.id === id);
    },

    updateMissa(updatedMissa) {
        const index = this.missas.findIndex(missa => missa.id === updatedMissa.id);
        if (index !== -1) {
            this.missas[index] = { ...this.missas[index], ...updatedMissa };
            this.saveMissas();
            return true;
        }
        return false;
    },

    deleteMissa(id) {
        this.missas = this.missas.filter(missa => missa.id !== id);
        this.saveMissas();
    },

    // Retorna uma lista única e ordenada de locais (para o formulário de escalas)
    getUniqueLocals() {
        // Usa Set para garantir unicidade e depois ordena alfabeticamente
        return [...new Set(this.missas.map(m => m.local))].sort();
    }
};

// ====================================================================================
// MISSA VIEW (Manipulação da Interface)
// ====================================================================================

const MissaView = {
    // === Funções do Painel Admin (mantidas) ===
    fillFormForEdit(missa) {
        document.getElementById('missa-id').value = missa.id;
        document.getElementById('local').value = missa.local;
        document.getElementById('diaSemana').value = missa.diaSemana;
        document.getElementById('horario').value = missa.horario;
        
        document.getElementById('form-title').innerHTML = '<i class="fas fa-edit"></i> Editar Horário de Missa';
        document.querySelector('.btn-submit').textContent = 'Salvar Alterações';
    },

    renderAdminList() {
        const list = document.getElementById('missas-list');
        if (!list) return;

        list.innerHTML = '';
        const missas = MissaModel.missas;

        if (missas.length === 0) {
            list.innerHTML = '<li><p class="placeholder-text" style="padding: 10px;">Nenhum horário de Missa cadastrado.</p></li>';
            return;
        }

        missas.forEach(missa => {
            const li = document.createElement('li');
            li.innerHTML = `
                <div style="flex-grow: 1;">
                    <strong>${missa.diaSemana} - ${missa.horario}</strong> 
                    <span style="display: block; font-size: 0.9em; color: #ccc;"><i class="fas fa-map-marker-alt"></i> ${missa.local}</span>
                </div>
                <div>
                    <button class="btn-edit-missa" data-id="${missa.id}"><i class="fas fa-edit"></i> Editar</button>
                    <button class="btn-delete-missa" data-id="${missa.id}"><i class="fas fa-trash"></i> Excluir</button>
                </div>
            `;
            
            li.querySelector('.btn-edit-missa').addEventListener('click', (e) => {
                MissaController.startEdit(e.currentTarget.dataset.id);
            });
            li.querySelector('.btn-delete-missa').addEventListener('click', (e) => {
                MissaController.handleDelete(e.currentTarget.dataset.id);
            });

            list.appendChild(li);
        });
    },
    
    // === NOVO: Funções para a Página Principal (Home) ===
    renderHomeList() {
        const listContainer = document.getElementById('missa-horarios-list');
        if (!listContainer) return;

        listContainer.innerHTML = '';
        const missas = MissaModel.missas;

        if (missas.length === 0) {
            listContainer.innerHTML = '<p class="placeholder-text-small">Nenhum horário fixo de Missa cadastrado. Acesse o Painel Admin de Horários Fixos para configurar.</p>';
            return;
        }
        
        // Agrupa as missas por Local para melhor visualização
        const groupedByLocal = missas.reduce((acc, missa) => {
            if (!acc[missa.local]) {
                acc[missa.local] = [];
            }
            acc[missa.local].push(missa);
            return acc;
        }, {});
        
        // Renderiza cada grupo (Local/Capela)
        for (const local in groupedByLocal) {
            const localGroup = document.createElement('div');
            localGroup.className = 'missa-group';
            
            localGroup.innerHTML = `
                <h4 class="local-title"><i class="fas fa-location-arrow"></i> ${local}</h4>
                <ul class="horario-list"></ul>
            `;
            
            const ul = localGroup.querySelector('.horario-list');
            groupedByLocal[local].forEach(missa => {
                const li = document.createElement('li');
                li.innerHTML = `
                    <span class="horario-time">${missa.horario}</span> 
                    <span class="horario-day">${missa.diaSemana}</span>
                `;
                ul.appendChild(li);
            });
            
            listContainer.appendChild(localGroup);
        }
    }
};


// ====================================================================================
// MISSA CONTROLLER (Manipulação de Eventos)
// ====================================================================================

const MissaController = {
    
    // Função de inicialização para o Painel Admin de Missas
    initAdmin() {
        if (document.getElementById('missa-form')) {
            document.getElementById('missa-form').addEventListener('submit', this.handleFormSubmit);
            this.fillSelectOptions();
            MissaView.renderAdminList();
            
            // Adiciona listener para o botão de resetar o formulário de edição
            const resetButton = document.getElementById('reset-form');
            if(resetButton) {
                resetButton.addEventListener('click', this.resetForm);
            }
        }
    },
    
    // NOVO: Função de inicialização para a Página Principal (Home)
    initHome() {
         // Se o elemento de lista da Home existir, renderiza
         if (document.getElementById('missa-horarios-list')) {
             MissaView.renderHomeList();
         }
    },
    
    // Inicialização principal: chama a função específica baseada na página
    init() {
        this.initAdmin(); // Tenta inicializar o admin
        this.initHome();  // Tenta inicializar a home
    },

    // Popula os dropdowns de Local e Dia da Semana (usado apenas no Admin)
    fillSelectOptions() {
        const localSelect = document.getElementById('local');
        const diaSemanaSelect = document.getElementById('diaSemana');
        
        // Locais
        localSelect.innerHTML = '<option value="" disabled selected>Selecione o Local</option>';
        MissaModel.locais.forEach(local => {
            localSelect.innerHTML += `<option value="${local}">${local}</option>`;
        });
        
        // Dias da Semana
        diaSemanaSelect.innerHTML = '<option value="" disabled selected>Selecione o Dia</option>';
        MissaModel.diasSemana.forEach(dia => {
            diaSemanaSelect.innerHTML += `<option value="${dia}">${dia}</option>`;
        });
    },

    handleFormSubmit(e) {
        e.preventDefault();
        
        const id = document.getElementById('missa-id').value;
        const local = document.getElementById('local').value;
        const diaSemana = document.getElementById('diaSemana').value;
        const horario = document.getElementById('horario').value;

        if (!local || !diaSemana || !horario) {
            AppUtils.showToast("Erro: Preencha todos os campos da Missa.", 'error');
            return;
        }

        const missa = {
            id: id || AppUtils.generateId(),
            local,
            diaSemana,
            horario
        };

        if (id) {
            MissaModel.updateMissa(missa);
            AppUtils.showToast(`Horário de Missa atualizado para ${horario} na ${local}.`, 'success');
        } else {
            MissaModel.addMissa(missa);
            AppUtils.showToast(`Novo horário de Missa (${horario}) adicionado!`, 'success');
        }
        
        this.resetForm();
        MissaView.renderAdminList();
        // NOTA: A AppView.populateLocalOptions() em script.js será chamada após qualquer alteração
    },

    startEdit(id) {
        const missa = MissaModel.getMissaById(id);
        if (missa) {
            MissaView.fillFormForEdit(missa);
            window.scrollTo(0, 0); 
        }
    },

    resetForm() {
        document.getElementById('missa-form').reset();
        document.getElementById('missa-id').value = '';
        document.getElementById('form-title').innerHTML = '<i class="fas fa-plus-circle"></i> Cadastrar Novo Horário Fixo';
        document.querySelector('.btn-submit').textContent = 'Cadastrar Horário';
    },
    
    handleDelete(id) {
        if (confirm("Tem certeza que deseja remover este horário de Missa fixo?")) {
            MissaModel.deleteMissa(id);
            MissaView.renderAdminList();
            AppUtils.showToast("Horário de Missa removido.", 'error');
            this.resetForm();
            // NOTA: A AppView.populateLocalOptions() em script.js será chamada após qualquer alteração
        }
    }
};

// Inicia o controlador de Missas no DOMContentLoaded (tanto na Home quanto no Admin)
document.addEventListener('DOMContentLoaded', () => {
    MissaController.init();
});