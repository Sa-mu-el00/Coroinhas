// ====================================================================================
// BLOG MODEL (Gestão de Dados do Blog)
// ====================================================================================

const BlogModel = {
    // Inicializa posts do Local Storage
    posts: JSON.parse(localStorage.getItem('santaClaraBlogPosts')) || [],
    
    savePosts() {
        localStorage.setItem('santaClaraBlogPosts', JSON.stringify(this.posts));
    },

    addPost(post) {
        this.posts.push(post);
        this.savePosts();
    },

    getPostById(id) {
        return this.posts.find(post => post.id === id);
    },

    updatePost(updatedPost) {
        const index = this.posts.findIndex(post => post.id === updatedPost.id);
        if (index !== -1) {
            this.posts[index] = updatedPost;
            this.savePosts();
            return true;
        }
        return false;
    },

    deletePost(id) {
        this.posts = this.posts.filter(post => post.id !== id);
        this.savePosts();
    },

    // Retorna o último artigo e todos os avisos para a página principal
    getHomepageContent() {
        const notices = this.posts
            .filter(post => post.tipo === 'aviso')
            .sort((a, b) => b.timestamp - a.timestamp); // Mais recentes primeiro
            
        const articles = this.posts
            .filter(post => post.tipo === 'artigo')
            .sort((a, b) => b.timestamp - a.timestamp);
        
        // Retorna o aviso mais recente (ou 3, se houver) e o artigo mais recente
        return {
            notices: notices.slice(0, 3), 
            latestArticle: articles.length > 0 ? articles[0] : null
        };
    }
};

// ====================================================================================
// BLOG VIEW (Manipulação da Interface do Blog)
// ====================================================================================

const BlogView = {
    // Renderiza a lista de posts no painel de administração (blog-admin.html)
    renderAdminList() {
        if (!document.getElementById('posts-list')) return;

        const list = document.getElementById('posts-list');
        list.innerHTML = '';

        if (BlogModel.posts.length === 0) {
            list.innerHTML = '<li><p class="placeholder-text" style="padding: 10px;">Nenhuma postagem publicada ainda.</p></li>';
            return;
        }

        BlogModel.posts
            .sort((a, b) => b.timestamp - a.timestamp) // Mais recentes no topo
            .forEach(post => {
                const li = document.createElement('li');
                li.innerHTML = `
                    <div style="flex-grow: 1;">
                        <strong>[${post.tipo.toUpperCase()}] ${post.titulo}</strong> 
                        <span style="display: block; font-size: 0.8em; color: #ccc;">Autor: ${post.autor}</span>
                    </div>
                    <div>
                        <button class="btn-edit-blog" data-id="${post.id}"><i class="fas fa-edit"></i> Editar</button>
                        <button class="btn-delete-blog" data-id="${post.id}"><i class="fas fa-trash"></i> Excluir</button>
                    </div>
                `;
                
                li.querySelector('.btn-edit-blog').addEventListener('click', (e) => {
                    BlogController.startEdit(e.currentTarget.dataset.id);
                });
                li.querySelector('.btn-delete-blog').addEventListener('click', (e) => {
                    BlogController.handleDelete(e.currentTarget.dataset.id);
                });

                list.appendChild(li);
            });
    },

    // Renderiza o conteúdo do blog na página principal (index.html)
    renderHomepageContent() {
        if (!document.getElementById('blog-output')) return;

        const output = document.getElementById('blog-output');
        output.innerHTML = '';
        const content = BlogModel.getHomepageContent();

        // 1. Renderiza Avisos
        if (content.notices.length > 0) {
            content.notices.forEach(notice => {
                const noticeDiv = document.createElement('div');
                noticeDiv.className = 'blog-notice';
                noticeDiv.innerHTML = `
                    <h4><i class="fas fa-exclamation-triangle"></i> AVISO IMPORTANTE:</h4>
                    <p>${notice.conteudo.substring(0, 150)}${notice.conteudo.length > 150 ? '...' : ''}</p>
                    <small>Publicado por ${notice.autor}</small>
                `;
                output.appendChild(noticeDiv);
            });
        }
        
        // 2. Renderiza o Último Artigo
        if (content.latestArticle) {
            const article = content.latestArticle;
            const articleDiv = document.createElement('div');
            articleDiv.className = 'blog-article-summary';
            // Criamos um link simples para simular a navegação para o conteúdo completo
            articleDiv.innerHTML = `
                <h4><i class="fas fa-book-open"></i> Formação: ${article.titulo}</h4>
                <p>${article.conteudo.substring(0, 200)}...</p>
                <small>Autor: ${article.autor} | Clique para ler mais</small>
            `;
            // Nota: Em uma aplicação real, aqui haveria um link para "artigo.html?id=XXX"
            articleDiv.addEventListener('click', () => {
                alert(`Simulação: Navegando para o artigo completo: "${article.titulo}". Conteúdo: ${article.conteudo}`);
            });
            output.appendChild(articleDiv);
        }

        if (content.notices.length === 0 && !content.latestArticle) {
             output.innerHTML = '<p class="placeholder-text">Nenhum aviso ou artigo publicado. Vá para o Painel de Administração.</p>';
        }
    }
};


// ====================================================================================
// BLOG CONTROLLER (Manipulação de Eventos e Lógica do Blog)
// ====================================================================================

const BlogController = {
    
    init() {
        // Se estiver na página de administração, inicia a lógica de Admin
        if (document.getElementById('blog-form')) {
            document.getElementById('blog-form').addEventListener('submit', this.handleFormSubmit);
            BlogView.renderAdminList();
        } 
        
        // Se estiver na página principal, carrega o conteúdo público
        if (document.getElementById('blog-output')) {
            BlogView.renderHomepageContent();
        }
    },
    
    // Lida com a criação e edição de postagens
    handleFormSubmit(e) {
        e.preventDefault();
        
        const id = document.getElementById('post-id').value;
        const tipo = document.getElementById('tipo').value;
        const titulo = document.getElementById('titulo').value.trim();
        const conteudo = document.getElementById('conteudo').value.trim();
        const autor = document.getElementById('autor').value.trim();

        if (!titulo || !conteudo || !autor) {
            AppUtils.showToast("Erro: Preencha todos os campos da postagem.", 'error');
            return;
        }

        const post = {
            id: id || AppUtils.generateId(),
            tipo,
            titulo,
            conteudo,
            autor,
            timestamp: Date.now()
        };

        if (id) {
            // Edição
            BlogModel.updatePost(post);
            AppUtils.showToast(`Postagem "${titulo}" atualizada com sucesso!`, 'success');
        } else {
            // Criação
            BlogModel.addPost(post);
            AppUtils.showToast(`Postagem "${titulo}" publicada com sucesso!`, 'success');
        }
        
        // Limpa e renderiza
        BlogController.resetForm();
        BlogView.renderAdminList();
    },

    // Preenche o formulário para edição
    startEdit(id) {
        const post = BlogModel.getPostById(id);
        if (post) {
            document.getElementById('post-id').value = post.id;
            document.getElementById('tipo').value = post.tipo;
            document.getElementById('titulo').value = post.titulo;
            document.getElementById('conteudo').value = post.conteudo;
            document.getElementById('autor').value = post.autor;
            
            document.getElementById('form-title').innerHTML = '<i class="fas fa-edit"></i> Editar Postagem Existente';
            document.querySelector('.btn-submit').textContent = 'Salvar Alterações';
            
            AppUtils.showToast("Modo de Edição Ativado.", 'success');
            window.scrollTo(0, 0); // Rola para o topo do formulário
        }
    },

    // Limpa o formulário e volta para o modo de criação
    resetForm() {
        document.getElementById('blog-form').reset();
        document.getElementById('post-id').value = '';
        document.getElementById('form-title').innerHTML = '<i class="fas fa-feather-alt"></i> Novo Artigo/Aviso';
        document.querySelector('.btn-submit').textContent = 'Publicar Postagem';
    },
    
    // Lida com a exclusão de postagens
    handleDelete(id) {
        if (confirm("Tem certeza que deseja remover esta postagem?")) {
            BlogModel.deletePost(id);
            BlogView.renderAdminList();
            AppUtils.showToast("Postagem removida.", 'error');
            this.resetForm(); // Limpa o formulário caso estivesse em modo de edição
        }
    }
};

// Inicia o controlador do blog na página apropriada
document.addEventListener('DOMContentLoaded', () => {
    BlogController.init();
});