export default typeof window !== 'undefined' ? window.fetch.bind(window) : fetch;
export const Headers = typeof window !== 'undefined' ? window.Headers : globalThis.Headers;
export const Request = typeof window !== 'undefined' ? window.Request : globalThis.Request;
export const Response = typeof window !== 'undefined' ? window.Response : globalThis.Response;
export const FormData = typeof window !== 'undefined' ? window.FormData : globalThis.FormData;
export const Blob = typeof window !== 'undefined' ? window.Blob : globalThis.Blob;
export const File = typeof window !== 'undefined' ? window.File : globalThis.File;
export const formDataToBlob = (fd: any) => new Blob();
