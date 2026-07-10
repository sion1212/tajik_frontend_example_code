const state = {
  users: [],
  posts: [],
  selectedUserId: 'all',
  selectedUserPostCount: null,
  emails: [],
  editingUserId: null,
  editingPostId: null,
  loading: false,
};

const elements = {
  refreshButton: document.querySelector('#refreshButton'),
  statusDot: document.querySelector('#statusDot'),
  statusText: document.querySelector('#statusText'),
  userCount: document.querySelector('#userCount'),
  postCount: document.querySelector('#postCount'),
  activeFilter: document.querySelector('#activeFilter'),
  selectedUserPostCount: document.querySelector('#selectedUserPostCount'),
  userForm: document.querySelector('#userForm'),
  userFormTitle: document.querySelector('#userFormTitle'),
  userSubmitButton: document.querySelector('#userSubmitButton'),
  userName: document.querySelector('#userName'),
  userEmail: document.querySelector('#userEmail'),
  userPassword: document.querySelector('#userPassword'),
  passwordLabel: document.querySelector('#passwordLabel'),
  cancelUserEdit: document.querySelector('#cancelUserEdit'),
  userFilter: document.querySelector('#userFilter'),
  userList: document.querySelector('#userList'),
  showEmailsButton: document.querySelector('#showEmailsButton'),
  hideEmailsButton: document.querySelector('#hideEmailsButton'),
  emailPanel: document.querySelector('#emailPanel'),
  emailList: document.querySelector('#emailList'),
  postForm: document.querySelector('#postForm'),
  postFormTitle: document.querySelector('#postFormTitle'),
  postSubmitButton: document.querySelector('#postSubmitButton'),
  postAuthor: document.querySelector('#postAuthor'),
  postTitle: document.querySelector('#postTitle'),
  postContent: document.querySelector('#postContent'),
  cancelPostEdit: document.querySelector('#cancelPostEdit'),
  boardTitle: document.querySelector('#boardTitle'),
  visiblePostCount: document.querySelector('#visiblePostCount'),
  postGrid: document.querySelector('#postGrid'),
};

async function request(path, options = {}) {
  const response = await fetch(`/api${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const text = await response.text();
  const data = text ? tryParseJson(text) : null;

  if (!response.ok) {
    const message = data && data.message ? data.message : text || 'Request failed.';
    throw new Error(message);
  }

  return data;
}

function tryParseJson(value) {
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function setStatus(message, busy = false) {
  elements.statusText.textContent = message;
  elements.statusDot.classList.toggle('busy', busy);
}

function setLoading(value) {
  state.loading = value;
  document.querySelectorAll('button, input, select, textarea').forEach((element) => {
    element.disabled = value;
  });

  if (state.editingPostId) {
    elements.postAuthor.disabled = true;
  }

  setStatus(elements.statusText.textContent, value);
}

async function loadData(nextSelectedUserId = state.selectedUserId) {
  setLoading(true);
  try {
    const [users, posts] = await Promise.all([request('/user/readAll'), request('/post/readAll')]);
    state.users = Array.isArray(users) ? users : [];
    state.posts = Array.isArray(posts) ? posts : [];
    state.selectedUserId = nextSelectedUserId;
    setStatus('Live data is up to date.');
    await loadSelectedUserPostCount();
    render();
  } catch (error) {
    setStatus(`Connection error: ${error.message}`);
  } finally {
    setLoading(false);
  }
}

async function loadSelectedUserPostCount() {
  if (state.selectedUserId === 'all') {
    state.selectedUserPostCount = null;
    return;
  }

  try {
    const count = await request(`/post/number/${state.selectedUserId}`);
    state.selectedUserPostCount = Number(count);
  } catch (error) {
    state.selectedUserPostCount = null;
    setStatus(`Post count lookup failed: ${error.message}`);
  }
}

async function submitUser(event) {
  event.preventDefault();
  setLoading(true);

  try {
    if (state.editingUserId) {
      await request(`/user/update/${state.editingUserId}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: elements.userName.value.trim(),
          email: elements.userEmail.value.trim(),
        }),
      });
      setStatus('User profile updated.');
    } else {
      await request('/user/add', {
        method: 'POST',
        body: JSON.stringify({
          name: elements.userName.value.trim(),
          email: elements.userEmail.value.trim(),
          password: elements.userPassword.value,
        }),
      });
      setStatus('New user created.');
    }

    resetUserForm();
    await loadData(state.selectedUserId);
  } catch (error) {
    setStatus(`User save failed: ${error.message}`);
  } finally {
    setLoading(false);
  }
}

async function submitPost(event) {
  event.preventDefault();
  setLoading(true);

  try {
    if (state.editingPostId) {
      await request(`/post/update/${state.editingPostId}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: elements.postTitle.value.trim(),
          content: elements.postContent.value.trim(),
        }),
      });
      setStatus('Post updated.');
    } else {
      await request('/post/add', {
        method: 'POST',
        body: JSON.stringify({
          title: elements.postTitle.value.trim(),
          content: elements.postContent.value.trim(),
          userId: Number(elements.postAuthor.value),
        }),
      });
      setStatus('New post published.');
    }

    resetPostForm();
    await loadData(state.selectedUserId);
  } catch (error) {
    setStatus(`Post save failed: ${error.message}`);
  } finally {
    setLoading(false);
  }
}

async function deleteUser(id) {
  setLoading(true);
  try {
    await request(`/user/delete/${id}`, { method: 'DELETE' });
    setStatus('User deleted.');
    resetUserForm();
    await loadData(String(id) === String(state.selectedUserId) ? 'all' : state.selectedUserId);
  } catch (error) {
    setStatus(`User delete failed: ${error.message}`);
  } finally {
    setLoading(false);
  }
}

async function deletePost(id) {
  setLoading(true);
  try {
    await request(`/post/delete/${id}`, { method: 'DELETE' });
    setStatus('Post deleted.');
    resetPostForm();
    await loadData(state.selectedUserId);
  } catch (error) {
    setStatus(`Post delete failed: ${error.message}`);
  } finally {
    setLoading(false);
  }
}

async function showAllEmails() {
  setLoading(true);
  try {
    const emails = await request('/user/get_password');
    state.emails = Array.isArray(emails) ? emails : [];
    elements.emailPanel.classList.remove('hidden');
    setStatus('Email list loaded.');
    renderEmails();
  } catch (error) {
    setStatus(`Email lookup failed: ${error.message}`);
  } finally {
    setLoading(false);
  }
}

function editUser(user) {
  state.editingUserId = user.id;
  elements.userName.value = user.name || '';
  elements.userEmail.value = user.email || '';
  elements.userPassword.value = '';
  renderForms();
}

function editPost(post) {
  state.editingPostId = post.id;
  elements.postAuthor.value = post.userId ? String(post.userId) : '';
  elements.postTitle.value = post.title || '';
  elements.postContent.value = post.content || '';
  renderForms();
}

function resetUserForm() {
  state.editingUserId = null;
  elements.userForm.reset();
  renderForms();
}

function resetPostForm() {
  state.editingPostId = null;
  elements.postForm.reset();
  renderForms();
}

function getActiveUser() {
  return state.users.find((user) => String(user.id) === String(state.selectedUserId));
}

function getVisiblePosts() {
  if (state.selectedUserId === 'all') {
    return state.posts;
  }

  return state.posts.filter((post) => String(post.userId) === String(state.selectedUserId));
}

function render() {
  const activeUser = getActiveUser();
  const visiblePosts = getVisiblePosts();

  elements.userCount.textContent = state.users.length;
  elements.postCount.textContent = state.posts.length;
  elements.activeFilter.textContent = activeUser ? activeUser.name : 'All';
  elements.selectedUserPostCount.textContent = state.selectedUserPostCount ?? 'Pick one';
  elements.boardTitle.textContent = activeUser ? `${activeUser.name}'s posts` : 'All posts';
  elements.visiblePostCount.textContent = `${visiblePosts.length} items`;

  renderUserOptions();
  renderPostAuthorOptions();
  renderUsers();
  renderPosts(visiblePosts);
  renderEmails();
  renderForms();
}

function renderUserOptions() {
  elements.userFilter.innerHTML = '<option value="all">All posts</option>';
  state.users.forEach((user) => {
    const option = document.createElement('option');
    option.value = user.id;
    option.textContent = user.name;
    elements.userFilter.appendChild(option);
  });
  elements.userFilter.value = state.selectedUserId;
}

function renderPostAuthorOptions() {
  elements.postAuthor.innerHTML = '<option value="">Choose an author</option>';
  state.users.forEach((user) => {
    const option = document.createElement('option');
    option.value = user.id;
    option.textContent = user.name;
    elements.postAuthor.appendChild(option);
  });
}

function renderUsers() {
  elements.userList.innerHTML = '';

  if (state.users.length === 0) {
    elements.userList.innerHTML = '<p class="empty-text">No users yet.</p>';
    return;
  }

  state.users.forEach((user) => {
    const card = document.createElement('article');
    card.className = 'row-card';
    card.innerHTML = `
      <div>
        <strong>${escapeHtml(user.name || '')}</strong>
        <span>${escapeHtml(user.email || '')}</span>
      </div>
      <div class="row-actions">
        <button type="button" data-action="edit-user" data-id="${user.id}">Edit</button>
        <button type="button" class="danger-button" data-action="delete-user" data-id="${user.id}">Delete</button>
      </div>
    `;
    elements.userList.appendChild(card);
  });
}

function renderPosts(posts) {
  elements.postGrid.innerHTML = '';

  if (posts.length === 0) {
    elements.postGrid.innerHTML = '<p class="empty-text wide">No posts to display.</p>';
    return;
  }

  posts.forEach((post, index) => {
    const card = document.createElement('article');
    card.className = 'post-card';
    card.innerHTML = `
      <div>
        <p class="post-author">${escapeHtml(post.userName || `User #${post.userId}`)}</p>
        <h3>${escapeHtml(post.title || '')}</h3>
        <p>${escapeHtml(post.content || '')}</p>
      </div>
      <div class="row-actions">
        <button type="button" data-action="edit-post" data-index="${index}" ${post.id ? '' : 'disabled'}>Edit</button>
        <button type="button" class="danger-button" data-action="delete-post" data-id="${post.id || ''}" ${post.id ? '' : 'disabled'}>Delete</button>
      </div>
    `;
    elements.postGrid.appendChild(card);
  });
}

function renderEmails() {
  if (state.emails.length === 0) {
    elements.emailList.innerHTML = '<p class="empty-text">No emails returned.</p>';
    return;
  }

  const list = document.createElement('ul');
  state.emails.forEach((email) => {
    const item = document.createElement('li');
    item.textContent = email;
    list.appendChild(item);
  });
  elements.emailList.replaceChildren(list);
}

function renderForms() {
  elements.userFormTitle.textContent = state.editingUserId ? 'Edit user' : 'Create user';
  elements.userSubmitButton.textContent = state.editingUserId ? 'Save user' : 'Create user';
  elements.cancelUserEdit.classList.toggle('hidden', !state.editingUserId);
  elements.passwordLabel.classList.toggle('hidden', Boolean(state.editingUserId));
  elements.userPassword.required = !state.editingUserId;

  elements.postFormTitle.textContent = state.editingPostId ? 'Edit post' : 'Write post';
  elements.postSubmitButton.textContent = state.editingPostId ? 'Save post' : 'Publish post';
  elements.cancelPostEdit.classList.toggle('hidden', !state.editingPostId);
  elements.postAuthor.disabled = Boolean(state.editingPostId) || state.loading;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function bindEvents() {
  elements.refreshButton.addEventListener('click', () => loadData());
  elements.userForm.addEventListener('submit', submitUser);
  elements.postForm.addEventListener('submit', submitPost);
  elements.cancelUserEdit.addEventListener('click', resetUserForm);
  elements.cancelPostEdit.addEventListener('click', resetPostForm);
  elements.showEmailsButton.addEventListener('click', showAllEmails);
  elements.hideEmailsButton.addEventListener('click', () => elements.emailPanel.classList.add('hidden'));

  elements.userFilter.addEventListener('change', async (event) => {
    state.selectedUserId = event.target.value;
    await loadSelectedUserPostCount();
    render();
  });

  elements.userList.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;

    const user = state.users.find((item) => String(item.id) === button.dataset.id);
    if (!user) return;

    if (button.dataset.action === 'edit-user') {
      editUser(user);
    }

    if (button.dataset.action === 'delete-user') {
      deleteUser(user.id);
    }
  });

  elements.postGrid.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;

    if (button.dataset.action === 'edit-post') {
      const post = getVisiblePosts()[Number(button.dataset.index)];
      if (post) editPost(post);
    }

    if (button.dataset.action === 'delete-post' && button.dataset.id) {
      deletePost(button.dataset.id);
    }
  });
}

bindEvents();
loadData('all');
