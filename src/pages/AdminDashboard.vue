<script setup>
import { ref, computed, onMounted } from 'vue';
import { storeToRefs } from 'pinia';
import { useRouter } from 'vue-router';
import { Notyf } from 'notyf';
import { useGlobalStore } from '../stores/global.js';
import api from '../api.js';

const router = useRouter();
const store = useGlobalStore();
const { user } = storeToRefs(store);
const notyf = new Notyf();

const posts = ref([]);
const isLoading = ref(false);
const fetchError = ref(null);
const isDeleting = ref(false);
const postToDelete = ref(null);
const showDeleteModal = ref(false);

const totalPosts = computed(() => posts.value.length);

const postsThisWeek = computed(() => {
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
  return posts.value.filter(p => new Date(p.createdAt) >= oneWeekAgo).length;
});

const uniqueAuthors = computed(() => {
  const ids = new Set(posts.value.map(p => p.author?._id ?? p.author));
  return ids.size;
});

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric'
  });
}

async function fetchPosts() {
  isLoading.value = true;
  fetchError.value = null;
  try {
    const res = await api.get('/posts');
    posts.value = Array.isArray(res.data) ? res.data : [];
  } catch (e) {
    fetchError.value = 'Failed to load posts. Please try again.';
  } finally {
    isLoading.value = false;
  }
}

function viewPost(id) {
  router.push({ name: 'PostDetail', params: { id } });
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
    notyf.error(e.response?.data?.message ?? 'Failed to delete post.');
  } finally {
    isDeleting.value = false;
  }
}

onMounted(async () => {
  if (!user.value.isAdmin) {
    router.replace({ name: 'Home' });
    return;
  }
  await fetchPosts();
});
</script>

<template>
  <div class="container py-5">

    <!-- Header -->
    <div class="d-flex justify-content-between align-items-center mb-4">
      <h1 class="fw-bold text-primary m-0">Admin Dashboard</h1>
      <span class="badge bg-warning text-dark">
        <i class="bi bi-shield-fill-check me-1"></i>Admin
      </span>
    </div>

    <!-- Stat cards -->
    <div class="row g-3 mb-4">
      <div class="col-md-4">
        <div class="p-3 rounded-3 bg-light text-center">
          <p class="text-muted small mb-1">Total Posts</p>
          <p class="fs-3 fw-bold mb-0">{{ totalPosts }}</p>
        </div>
      </div>
      <div class="col-md-4">
        <div class="p-3 rounded-3 bg-light text-center">
          <p class="text-muted small mb-1">Total Authors</p>
          <p class="fs-3 fw-bold mb-0">{{ uniqueAuthors }}</p>
        </div>
      </div>
      <div class="col-md-4">
        <div class="p-3 rounded-3 bg-light text-center">
          <p class="text-muted small mb-1">Posts This Week</p>
          <p class="fs-3 fw-bold mb-0">{{ postsThisWeek }}</p>
        </div>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="isLoading" class="text-center py-5">
      <div class="spinner-border text-primary" role="status"></div>
      <p class="text-muted small mt-2">Loading posts...</p>
    </div>

    <!-- Error -->
    <div v-else-if="fetchError" class="alert alert-danger d-flex justify-content-between align-items-center">
      <span><i class="bi bi-exclamation-triangle-fill me-2"></i>{{ fetchError }}</span>
      <button class="btn btn-sm btn-outline-danger" @click="fetchPosts">
        <i class="bi bi-arrow-clockwise"></i> Retry
      </button>
    </div>

    <!-- Empty -->
    <div v-else-if="posts.length === 0" class="text-center py-5 text-muted">
      <i class="bi bi-journal-x fs-1 d-block mb-2"></i>
      <p>No posts found.</p>
    </div>

    <!-- Posts table -->
    <div v-else class="card border-0 shadow-sm rounded-4">
      <div class="card-header bg-white rounded-top-4 border-bottom d-flex justify-content-between align-items-center py-3">
        <span class="fw-semibold">All Posts</span>
        <span class="text-muted small">You can delete any post as admin</span>
      </div>
      <div class="table-responsive">
        <table class="table table-hover align-middle mb-0">
          <thead class="table-light">
            <tr>
              <th>Title</th>
              <th>Author</th>
              <th>Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="post in posts" :key="post._id">
              <td style="max-width: 240px;" class="text-truncate fw-semibold">{{ post.title }}</td>
              <td>
                <span class="badge bg-secondary text-white">
                  {{ post.author?.username ?? post.author?.email ?? 'Unknown' }}
                </span>
              </td>
              <td class="text-muted small">{{ formatDate(post.createdAt) }}</td>
              <td>
                <div class="d-flex gap-2">
                  <button class="btn btn-sm btn-outline-primary" @click="viewPost(post._id)">
                    <i class="bi bi-eye"></i> View
                  </button>
                  <button class="btn btn-sm btn-outline-danger" @click="confirmDelete(post)">
                    <i class="bi bi-trash"></i> Delete
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Delete Modal -->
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
              <span v-if="isDeleting" class="spinner-border spinner-border-sm me-1"></span>
              {{ isDeleting ? 'Deleting...' : 'Yes, Delete' }}
            </button>
          </div>
        </div>
      </div>
    </div>

  </div>
</template>