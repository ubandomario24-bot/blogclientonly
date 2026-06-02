<script setup>
import { ref, onMounted, computed } from 'vue';
import { storeToRefs } from 'pinia';
import { useRoute, useRouter } from 'vue-router';
import { Notyf } from 'notyf';
import { useGlobalStore } from '../stores/global.js';
import api from '../api.js';

const route = useRoute();
const router = useRouter();
const notyf = new Notyf();

const store = useGlobalStore();
const { user } = storeToRefs(store);

const post = ref(null);
const isLoading = ref(false);
const fetchError = ref(null);

const showDeleteModal = ref(false);
const isDeleting = ref(false);

const isAdmin = computed(() => user.value.isAdmin === true);

function isOwner(post) {
  return post.author?._id === user.value._id || post.author === user.value._id;
}

function canDelete(post) {
  return isOwner(post) || isAdmin.value;
}

function resolveError(e, context = 'operation') {
  const status = e.response?.status;
  const serverMsg = e.response?.data?.message;

  if (!e.response) return 'Network error. Please check your connection.';

  const messages = {
    400: serverMsg ?? 'Invalid request.',
    401: 'You are not logged in. Please log in and try again.',
    403: 'You do not have permission to perform this action.',
    404: 'Post not found.',
    500: 'Server error. Please try again later.',
  };

  return messages[status] ?? serverMsg ?? `Failed to complete ${context}. Please try again.`;
}

async function fetchPost() {
  isLoading.value = true;
  fetchError.value = null;
  try {
    const res = await api.get(`/posts/${route.params.id}`);
    post.value = res.data;
  } catch (e) {
    fetchError.value = resolveError(e, 'load post');
  } finally {
    isLoading.value = false;
  }
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric'
  });
}

async function handleDelete() {
  isDeleting.value = true;
  try {
    await api.delete(`/posts/${post.value._id}`);
    notyf.success('Post deleted successfully.');
    router.push({ name: 'NewsFeed' });
  } catch (e) {
    notyf.error(resolveError(e, 'delete post'));
  } finally {
    isDeleting.value = false;
    showDeleteModal.value = false;
  }
}

onMounted(fetchPost);
</script>

<template>
  <div class="container py-5">

    <!-- Back button -->
    <button class="btn btn-link text-primary p-0 mb-4 text-decoration-none" @click="router.back()">
      <i class="bi bi-arrow-left"></i> Back to Newsfeed
    </button>

    <!-- Loading -->
    <div v-if="isLoading" class="text-center py-5">
      <div class="spinner-border text-primary" role="status">
        <span class="visually-hidden">Loading post...</span>
      </div>
      <p class="text-muted small mt-2">Loading post...</p>
    </div>

    <!-- Error -->
    <div v-else-if="fetchError" class="alert alert-danger d-flex align-items-center justify-content-between gap-3">
      <div class="d-flex align-items-center gap-2">
        <i class="bi bi-exclamation-triangle-fill"></i>
        <span>{{ fetchError }}</span>
      </div>
      <button class="btn btn-sm btn-outline-danger" @click="fetchPost">
        <i class="bi bi-arrow-clockwise"></i> Retry
      </button>
    </div>

    <!-- Post content -->
    <div v-else-if="post" class="card shadow-sm border-0 rounded-4 p-4 p-md-5">

      <!-- Title + actions -->
      <div class="d-flex justify-content-between align-items-start mb-3">
        <h2 class="fw-bold text-primary mb-0">{{ post.title }}</h2>
        <div class="d-flex gap-2 ms-3">
          <button
            v-if="isOwner(post)"
            class="btn btn-sm btn-outline-secondary"
            @click="router.push({ name: 'NewsFeed' })"
          >
            <i class="bi bi-pencil"></i> Edit
          </button>
          <button
            v-if="canDelete(post)"
            class="btn btn-sm btn-outline-danger"
            @click="showDeleteModal = true"
          >
            <i class="bi bi-trash"></i> Delete
          </button>
        </div>
      </div>

      <!-- Meta -->
      <div class="d-flex align-items-center gap-2 text-muted small mb-4">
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

      <hr class="mb-4" />

      <!-- Content -->
      <p class="text-secondary lh-lg" style="white-space: pre-line; font-size: 1.05rem;">
        {{ post.content }}
      </p>

    </div>

    <!-- Delete Confirmation Modal -->
    <div v-if="showDeleteModal" class="modal fade show d-block" tabindex="-1" style="background: rgba(0,0,0,0.5);">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content rounded-4 border-0 shadow">
          <div class="modal-header border-0 pb-0">
            <h5 class="modal-title fw-semibold text-danger">Delete Post</h5>
            <button type="button" class="btn-close" :disabled="isDeleting" @click="showDeleteModal = false"></button>
          </div>
          <div class="modal-body">
            <p class="text-secondary mb-0">
              Are you sure you want to delete
              <strong>"{{ post?.title }}"</strong>?
              This action cannot be undone.
            </p>
          </div>
          <div class="modal-footer border-0 pt-0">
            <button class="btn btn-secondary" :disabled="isDeleting" @click="showDeleteModal = false">Cancel</button>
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