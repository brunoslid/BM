import { initializeApp } from "firebase/app";
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  User, 
  signOut 
} from "firebase/auth";
import firebaseConfig from "../../firebase-applet-config.json";

// Initialize Firebase App
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
// Request Workspace scope for specific drive file access
provider.addScope("https://www.googleapis.com/auth/drive.file");

// OAuth setup requires browser interactions
let isSigningIn = false;
let cachedAccessToken: string | null = typeof window !== "undefined" ? localStorage.getItem("livrovivo_oauth_token") : null;

// Initialize Auth listener
export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  if (typeof window !== "undefined" && !cachedAccessToken) {
    cachedAccessToken = localStorage.getItem("livrovivo_oauth_token");
  }

  // If we already have token stored in memory, reuse it
  if (cachedAccessToken && auth.currentUser) {
    if (onAuthSuccess) onAuthSuccess(auth.currentUser, cachedAccessToken);
  }

  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else {
        // Fallback: check localStorage again
        const storedToken = typeof window !== "undefined" ? localStorage.getItem("livrovivo_oauth_token") : null;
        if (storedToken) {
          cachedAccessToken = storedToken;
          if (onAuthSuccess) onAuthSuccess(user, storedToken);
        } else {
          cachedAccessToken = null;
          if (onAuthFailure) onAuthFailure();
        }
      }
    } else {
      cachedAccessToken = null;
      if (typeof window !== "undefined") {
        localStorage.removeItem("livrovivo_oauth_token");
      }
      if (onAuthFailure) onAuthFailure();
    }
  });
};

// Initiate Google Sign-In and fetch access token
export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error("Failed to acquire Google Drive API OAuth Access Token from authentication popup.");
    }

    cachedAccessToken = credential.accessToken;
    if (typeof window !== "undefined") {
      localStorage.setItem("livrovivo_oauth_token", credential.accessToken);
    }
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.error("Popup Authentication signed failure:", error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export const logoutGoogle = async () => {
  await signOut(auth);
  cachedAccessToken = null;
  if (typeof window !== "undefined") {
    localStorage.removeItem("livrovivo_oauth_token");
  }
};

// -------------------------------------------------------------
// GOOGLE DRIVE API INTEGRATION METHODS
// -------------------------------------------------------------

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  createdTime?: string;
  size?: string;
  webViewLink?: string;
}

/**
 * Searches for or creates the specified folder name
 * @param token Google OAuth Access Token
 * @param folderName Target Folder Name (e.g., "LIVRO VIVO")
 */
export async function getOrCreateFolder(token: string, folderName: string = "LIVRO VIVO"): Promise<string> {
  const query = encodeURIComponent(`name = '${folderName}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`);
  const searchUrl = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name)`;

  const searchRes = await fetch(searchUrl, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  if (!searchRes.ok) {
    throw new Error(`Google Drive API search failed: ${searchRes.statusText}`);
  }

  const searchData = await searchRes.json();
  if (searchData.files && searchData.files.length > 0) {
    return searchData.files[0].id;
  }

  // If folder doesn't exist, create it
  const createRes = await fetch("https://www.googleapis.com/drive/v3/files", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      name: folderName,
      mimeType: "application/vnd.google-apps.folder"
    })
  });

  if (!createRes.ok) {
    throw new Error(`Google Drive API Folder creation failed: ${createRes.statusText}`);
  }

  const createData = await createRes.json();
  return createData.id;
}

/**
 * Lists files inside Google Drive Livro Vivo Folder
 */
export async function listFolderFiles(token: string, folderId: string): Promise<DriveFileItem[]> {
  const query = encodeURIComponent(`'${folderId}' in parents and trashed = false`);
  const url = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,mimeType,createdTime,size,webViewLink)&orderBy=createdTime%20desc`;

  const res = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  if (!res.ok) {
    throw new Error(`Failed to list Google Drive folder files: ${res.statusText}`);
  }

  const data = await res.json();
  return data.files || [];
}

/**
 * Uploads a text/JSON file into specified folder using multipart protocol
 */
export async function uploadFileToFolder(
  token: string,
  folderId: string,
  fileName: string,
  content: string,
  mimeType: string = "text/plain"
): Promise<DriveFileItem> {
  // First, verify if the file with this name already exists in this folder to avoid duplicates on consecutive backups
  const query = encodeURIComponent(`'${folderId}' in parents and name = '${fileName}' and trashed = false`);
  const checkUrl = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name)`;
  const checkRes = await fetch(checkUrl, {
    headers: { Authorization: `Bearer ${token}` }
  });

  let existingFileId: string | null = null;
  if (checkRes.ok) {
    const checkData = await checkRes.json();
    if (checkData.files && checkData.files.length > 0) {
      existingFileId = checkData.files[0].id;
    }
  }

  const boundary = "------LivroVivoBound------";
  const metadata = {
    name: fileName,
    parents: existingFileId ? undefined : [folderId],
    mimeType: mimeType
  };

  const multipartBody = 
    `\r\n--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: ${mimeType}\r\n\r\n` +
    `${content}\r\n` +
    `--${boundary}--`;

  const url = existingFileId
    ? `https://www.googleapis.com/upload/drive/v3/files/${existingFileId}?uploadType=multipart`
    : `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart`;

  const method = existingFileId ? "PATCH" : "POST";

  const res = await fetch(url, {
    method: method,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": `multipart/related; boundary=${boundary}`
    },
    body: multipartBody
  });

  if (!res.ok) {
    throw new Error(`Failed to upload ${fileName} to Drive: ${res.statusText}`);
  }

  return await res.json();
}

/**
 * Trashes a specific file by ID
 */
export async function deleteDriveFile(token: string, fileId: string): Promise<boolean> {
  const url = `https://www.googleapis.com/drive/v3/files/${fileId}`;
  const res = await fetch(url, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  return res.ok;
}
