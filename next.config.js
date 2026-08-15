/** @type {import('next').NextConfig} */
module.exports = {
  experimental: {
    turbopackChunking: {
      minChunkSize: 500000,
      maxChunkCountPerGroup: 2,
      maxMergeChunkSize: 5000000,
    },
  },
};
