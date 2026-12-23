/** What the five worlds are sewn from. */
import type { WorldId } from '../game/levels';
import type { QuiltLook } from './quilt';

export const QUILTS: Record<WorldId, QuiltLook> = {
  louka: {
    cells: [['#f3e6c8', 'canvas', { fine: 0.62 }], ['#d9c489', 'canvas', { print: 'gingham', ink: '#f6ecd2', repeat: 0.333, fine: 0.62 }]],
    hem: ['#c5362e', 'canvas', { print: 'gingham', ink: '#fbe9d6', repeat: 0.17, fine: 0.5 }],
    thread: '#c5362e',
    patches: [['#3f6fb5', 'canvas', { print: 'blossoms', ink: '#f7f2e4', repeat: 0.55 }], ['#7fae52', 'felt'], ['#e88b8b', 'canvas', { print: 'dots', ink: '#fff4e6', repeat: 0.3 }]],
  },
  les: {
    cells: [['#e8d3a4', 'flannel'], ['#8fa66a', 'flannel', { print: 'tartan', ink: '#e8d9ae', repeat: 1 }]],
    hem: ['#7a4326', 'cord', { fine: 0.6 }],
    thread: '#fbe6bd',
    patches: [['#a63f2c', 'flannel', { print: 'tartan', ink: '#f0c98f', repeat: 0.6 }], ['#c98a3a', 'cord', { fine: 0.7 }], ['#56753a', 'felt']],
  },
  zima: {
    cells: [['#eef4f8', 'knit'], ['#bcd6e8', 'knit']],
    hem: ['#c94a4f', 'knit', { fine: 0.6 }],
    thread: '#b93a44',
    patches: [['#c94a4f', 'knit', { print: 'nordic', ink: '#fdf4ea', repeat: 0.9 }], ['#5b8f9d', 'felt'], ['#f1e2c4', 'curls']],
  },
  more: {
    cells: [['#5d82ad', 'denim', { ink: '#c7d8ea' }], ['#3f618d', 'denim', { ink: '#aac2dd' }]],
    hem: ['#e9d6b0', 'canvas', { fine: 0.7 }],
    thread: '#f2b250',
    patches: [['#e5604d', 'canvas', { print: 'stripes', ink: '#fbf1e0', repeat: 0.25 }], ['#f0c169', 'canvas'], ['#3fa5a5', 'felt', { print: 'waves', ink: '#e2f5ee', repeat: 0.8 }]],
  },
  noc: {
    cells: [['#54488e', 'velvet'], ['#41366f', 'velvet', { print: 'stars', ink: '#8d80c9', repeat: 1 }]],
    hem: ['#e0b04a', 'satin', { fine: 1 }],
    thread: '#f6d27c',
    patches: [['#8e4aa6', 'velvet', { print: 'stars', ink: '#f8dc8a', repeat: 0.7 }], ['#2f7f93', 'sequins'], ['#d8648f', 'velvet']],
  },
};
