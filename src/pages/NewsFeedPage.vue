<script setup>
import { ref, onMounted, computed } from 'vue';
import { storeToRefs } from 'pinia';
import { Notyf } from 'notyf';
import { useRouter } from 'vue-router';
import { useGlobalStore } from '../stores/global.js';
import api from '../api.js';

// ✅ Fix: storeToRefs preserves reactivity
const store = useGlobalStore();
const { user } = storeToRefs(store);

const notyf = new Notyf();
const router = useRouter();

const posts = ref([]);
const isLoading = ref(false);
const fetchError = ref(null);

const showModal = ref(false);
const isEditing = ref(false);
const isSubmitting = ref(false);
const selectedPost = ref(null);

const showDeleteModal = ref(false);
const isDeleting = ref(false);
const postToDelete = ref(null);

const form = ref({ title: '', content: '' });
const formErrors = ref({ title: '', content: '' });

// ✅ Fix: user.value.isAdmin (was user.isAdmin)
const isAdmin = computed(() => user.value.isAdmin === true);

const isFormValid = computed(() =>
  form.value.title.trim() !== '' && form.value.content.trim() !== ''
);

// ✅ Fix: user.value._id (was user.id)
function isOwner(post) {
  return post.author?._id === user.value._id || post.author === user.value._id;
}

function canDelete(post) {
  return isOwner(post) || isAdmin.value;
}

function validateForm() {
  formErrors.value.title = form.value.title.trim() === ''
    ? 'Title is required.' : '';
  formErrors.value.content = form.value.content.trim() === ''
    ? 'Content is required.' : '';
  return !formErrors.value.title && !formErrors.value.content;
}

function resolveError(e, context = 'operation') {
  const status = e.response?.status;
  const serverMsg = e.response?.data?.message;

  if (!e.response) return 'Network error. Please check your connection.';

  const messages = {
    400: serverMsg ?? 'Invalid request. Please check your input.',
    401: 'You are not logged in. Please log in and try again.',
    403: 'You do not have permission to perform this action.',
    404: 'The post could not be found.',
    409: serverMsg ?? 'Conflict error. This may already exist.',
    422: serverMsg ?? 'Validation failed. Please check your input.',
    429: 'Too many requests. Please slow down and try again.',
    500: 'Server error. Please try again later.',
    503: 'Service unavailable. Please try again later.',
  };

  return messages[status] ?? serverMsg ?? `Failed to complete ${context}. Please try again.`;
}

async function fetchPosts() {
  isLoading.value = true;
  fetchError.value = null;
  try {
    const res = await api.get('/posts');
    if (!Array.isArray(res.data)) throw new Error('Unexpected response format.');
    posts.value = res.data;
  } catch (e) {
    fetchError.value = resolveError(e, 'load posts');
  } finally {
    isLoading.value = false;
  }
}

function viewPost(postId) {
  router.push({ name: 'PostDetail', params: { id: postId } });
}

function openCreateModal() {
  isEditing.value = false;
  selectedPost.value = null;
  form.value = { title: '', content: '' };
  formErrors.value = { title: '', content: '' };
  showModal.value = true;
}

function openEditModal(post) {
  isEditing.value = true;
  selectedPost.value = post;
  form.value = { title: post.title, content: post.content };
  formErrors.value = { title: '', content: '' };
  showModal.value = true;
}

function closeModal() {
  if (isSubmitting.value) return;
  showModal.value = false;
  form.value = { title: '', content: '' };
  formErrors.value = { title: '', content: '' };
  selectedPost.value = null;
}

async function handleSubmit() {
  if (!validateForm()) return;
  isSubmitting.value = true;
  try {
    if (isEditing.value) {
      const res = await api.patch(`/posts/${selectedPost.value._id}`, {
        title: form.value.title,
        content: form.value.content
      });
      if (!res.data?._id) throw new Error('Unexpected response from server.');
      const idx = posts.value.findIndex(p => p._id === selectedPost.value._id);
      if (idx !== -1) posts.value[idx] = res.data;
      notyf.success('Post updated successfully.');
    } else {
      const res = await api.post('/posts', {
        title: form.value.title,
        content: form.value.content
      });
      if (!res.data?._id) throw new Error('Unexpected response from server.');
      posts.value.unshift(res.data);
      notyf.success('Post created successfully.');
    }
    closeModal();
  } catch (e) {
    notyf.error(resolveError(e, isEditing.value ? 'update post' : 'create post'));
  } finally {
    isSubmitting.value = false;
  }
}

function confirmDelete(post) {
  postToDelete.value = post;
  showDeleteModal.value = true;
}

function cancelDelete() {
  if (isDeleting.value) return;
  postToDelete.value = null;
  showDeleteModal.value = false;
}

async function handleDelete() {
  isDeleting.value = true;
  try {
    await api.delete(`/posts/${postToDelete.value._id}`);
    posts.value = posts.value.filter(p => p._id !== postToDelete.value._id);
    notyf.success('Post deleted successfully.');
    cancelDelete();
  } catch (e) {
    notyf.error(resolveError(e, 'delete post'));
  } finally {
    isDeleting.value = false;
  }
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric'
  });
}

onMounted(fetchPosts);
</script>

<template>
  <div class="container py-5">

    <!-- Header -->
    <div class="d-flex justify-content-between align-items-center mb-4">
      <h2 class="fw-bold text-primary m-0">Newsfeed</h2>
      <button class="btn btn-primary" @click="openCreateModal">
        + Create Post
      </button>
    </div>

    <!-- Admin notice -->
    <div v-if="isAdmin" class="alert alert-warning d-flex align-items-center gap-2 mb-4 py-2">
      <i class="bi bi-shield-fill-check"></i>
      <span class="small">You are logged in as <strong>Admin</strong>. You can delete any post.</span>
    </div>

    <!-- Loading -->
    <div v-if="isLoading" class="text-center py-5">
      <div class="spinner-border text-primary" role="status">
        <span class="visually-hidden">Loading posts...</span>
      </div>
      <p class="text-muted small mt-2">Loading posts...</p>
    </div>

    <!-- Fetch error -->
    <div v-else-if="fetchError" class="alert alert-danger d-flex align-items-center justify-content-between gap-3">
      <div class="d-flex align-items-center gap-2">
        <i class="bi bi-exclamation-triangle-fill"></i>
        <span>{{ fetchError }}</span>
      </div>
      <button class="btn btn-sm btn-outline-danger" @click="fetchPosts">
        <i class="bi bi-arrow-clockwise"></i> Retry
      </button>
    </div>

    <!-- Empty state -->
    <div v-else-if="posts.length === 0" class="text-center py-5 text-muted">
      <i class="bi bi-journal-x fs-1 d-block mb-3"></i>
      <p class="fs-5 mb-0">No posts yet. Be the first to share something!</p>
    </div>

    <!-- Posts list -->
    <div v-else class="d-flex flex-column gap-4">
      <div
        v-for="post in posts"
        :key="post._id"
        class="card shadow-sm border-0 rounded-4 p-4"
      >
        <div class="d-flex justify-content-between align-items-start">
          <div>
            <h4
              class="fw-semibold text-primary mb-1"
              style="cursor: pointer;"
              @click="viewPost(post._id)"
            >
              {{ post.title }}
            </h4>
            <div class="d-flex align-items-center gap-2 text-muted small mb-3">
              <i class="bi bi-person-circle"></i>
              <span>{{ post.author?.username ?? post.author?.email ?? 'Unknown' }}</span>
              <span>&bull;</span>
              <i class="bi bi-calendar3"></i>
              <span>{{ formatDate(post.createdAt) }}</span>
              <span
                v-if="isAdmin && !isOwner(post)"
                class="badge bg-warning text-dark ms-1"
                style="font-size: 11px;"
              >Admin</span>
            </div>
          </div>

          <div class="d-flex gap-2">
            <button class="btn btn-sm btn-outline-primary" @click="viewPost(post._id)">
              <i class="bi bi-eye"></i> View
            </button>
            <button
              v-if="isOwner(post)"
              class="btn btn-sm btn-outline-secondary"
              @click="openEditModal(post)"
            >
              <i class="bi bi-pencil"></i> Edit
            </button>
            <button
              v-if="canDelete(post)"
              class="btn btn-sm btn-outline-danger"
              @click="confirmDelete(post)"
            >
              <i class="bi bi-trash"></i> Delete
            </button>
          </div>
        </div>

        <p class="text-secondary mb-0" style="white-space: pre-line; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;">
          {{ post.content }}
        </p>
        <button class="btn btn-link text-primary p-0 mt-2 text-decoration-none small" @click="viewPost(post._id)">
          Read more &rarr;
        </button>
      </div>
    </div>

    <!-- Create / Edit Modal -->
    <div v-if="showModal" class="modal fade show d-block" tabindex="-1" style="background: rgba(0,0,0,0.5);">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content rounded-4 border-0 shadow">
          <div class="modal-header border-0 pb-0">
            <h5 class="modal-title fw-semibold">
              {{ isEditing ? 'Edit Post' : 'Create New Post' }}
            </h5>
            <button type="button" class="btn-close" :disabled="isSubmitting" @click="closeModal"></button>
          </div>
          <div class="modal-body pt-3">
            <div class="mb-3">
              <label class="form-label fw-medium">Title</label>
              <input
                type="text"
                :class="['form-control', formErrors.title ? 'is-invalid' : '']"
                placeholder="Enter post title"
                v-model="form.title"
                @input="formErrors.title = ''"
              />
              <div v-if="formErrors.title" class="invalid-feedback">{{ formErrors.title }}</div>
            </div>
            <div class="mb-3">
              <label class="form-label fw-medium">Content</label>
              <textarea
                :class="['form-control', formErrors.content ? 'is-invalid' : '']"
                rows="5"
                placeholder="What's on your mind?"
                v-model="form.content"
                @input="formErrors.content = ''"
              ></textarea>
              <div v-if="formErrors.content" class="invalid-feedback">{{ formErrors.content }}</div>
            </div>
          </div>
          <div class="modal-footer border-0 pt-0">
            <button class="btn btn-secondary" :disabled="isSubmitting" @click="closeModal">Cancel</button>
            <button
              class="btn btn-primary"
              :disabled="!isFormValid || isSubmitting"
              @click="handleSubmit"
            >
              <span v-if="isSubmitting" class="spinner-border spinner-border-sm me-1" role="status"></span>
              {{ isSubmitting ? 'Saving...' : (isEditing ? 'Save Changes' : 'Publish Post') }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Delete Confirmation Modal -->
    <div v-if="showDeleteModal" class="modal fade show d-block" tabindex="-1" style="background: rgba(0,0,0,0.5);">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content rounded-4 border-0 shadow">
          <div class="modal-header border-0 pb-0">
            <h5 class="modal-title fw-semibold text-danger">Delete Post</h5>
            <button type="button" class="btn-close" :disabled="isDeleting" @click="cancelDelete"></button>
          </div>
          <div class="modal-body">
            <p class="text-secondary mb-0">
              Are you sure you want to delete
              <strong>"{{ postToDelete?.title }}"</strong>?
              This action cannot be undone.
            </p>
          </div>
          <div class="modal-footer border-0 pt-0">
            <button class="btn btn-secondary" :disabled="isDeleting" @click="cancelDelete">Cancel</button>
            <button class="btn btn-danger" :disabled="isDeleting" @click="handleDelete">
              <span v-if="isDeleting" class="spinner-border spinner-border-sm me-1" role="status"></span>
              {{ isDeleting ? 'Deleting...' : 'Yes, Delete' }}
            </button>
          </div>
        </div>
      </div>
    </div>

  </div>
</template>