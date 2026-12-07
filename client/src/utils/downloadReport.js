import api from '../api/axiosClient';

/**
 * Downloads an authorized medical report PDF as a browser file and extracts
 * any JSON error message returned inside an Axios blob error response.
 */
export const downloadReportPdf = async (reportId, filename, fallbackName = 'Medical_Report.pdf') => {
  try {
    const response = await api.get(`/reports/${reportId}/download`, {
      responseType: 'blob',
    });

    const blobUrl = window.URL.createObjectURL(
      new Blob([response.data], { type: response.headers['content-type'] || 'application/pdf' })
    );
    const link = document.createElement('a');
    link.href = blobUrl;
    link.setAttribute('download', filename || fallbackName);
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => window.URL.revokeObjectURL(blobUrl), 1000);
  } catch (err) {
    let message = 'Unauthorized or file unavailable.';
    if (err.response?.data instanceof Blob) {
      try {
        const parsed = JSON.parse(await err.response.data.text());
        if (parsed?.message) message = parsed.message;
      } catch {
        // Ignore non-JSON error payloads
      }
    } else if (err.response?.data?.message) {
      message = err.response.data.message;
    }
    throw new Error(message);
  }
};
