import { defineStore } from 'pinia';
import api from '@/services/api';
import type { RoomCategory, Testimonial, GalleryImage } from '@/types';
import { SAMPLE_ROOM_CATEGORIES } from '@/data/sampleRoomCategories';

interface ContentState {
  categories: RoomCategory[];
  usingSampleRoomCatalog: boolean;
  testimonials: Testimonial[];
  gallery: GalleryImage[];
  loaded: boolean;
}

export const useContentStore = defineStore('content', {
  state: (): ContentState => ({ categories: [], usingSampleRoomCatalog: false, testimonials: [], gallery: [], loaded: false }),
  actions: {
    async loadAll() {
      if (this.loaded) return;
      await Promise.all([this.loadRooms(), this.loadTestimonials(), this.loadGallery()]);
      this.loaded = true;
    },
    async loadRooms() {
      try {
        const { data } = await api.get('/rooms');
        this.categories = data.data.length ? data.data : SAMPLE_ROOM_CATEGORIES;
        this.usingSampleRoomCatalog = data.data.length === 0;
        if (this.usingSampleRoomCatalog) {
          console.warn('[content] Room API returned no categories; showing sample listings.');
        }
      } catch (error) {
        this.categories = SAMPLE_ROOM_CATEGORIES;
        this.usingSampleRoomCatalog = true;
        throw error;
      }
    },
    async loadTestimonials() {
      const { data } = await api.get('/testimonials');
      this.testimonials = data.data;
    },
    async loadGallery() {
      const { data } = await api.get('/gallery');
      this.gallery = data.data;
    },
    categoryBySlug(slug: string): RoomCategory | undefined {
      return this.categories.find((c) => c.slug === slug || c.id === slug);
    },
  },
});
