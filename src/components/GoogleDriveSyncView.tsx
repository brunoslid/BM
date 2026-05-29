import React, { useState, useEffect } from "react";
import { 
  getOrCreateFolder, 
  listFolderFiles, 
  uploadFileToFolder, 
  deleteDriveFile, 
  DriveFileItem, 
  googleSignIn, 
  initAuth, 
  logoutGoogle 
} from "../lib/googleDriveService";
import { Book, Note, Project } from "../types";
import { 
  Cloud, CloudLightning, RefreshCw, FolderOpen, FileText, Trash2, 
  CheckCircle, AlertCircle, Calendar, Download, LogOut, Sparkles, BookOpen, Layers
} from "lucide-react";
import { User } from "firebase/auth";

interface GoogleDriveSyncViewProps {
  books: Book[];
  notes: Note[];
  projects: Project[];
  onNavigate: (screen: string) => void;
}

export default function GoogleDriveSyncView({ books, notes, projects, onNavigate }: GoogleDriveSyncViewProps) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [folderId, setFolderId] = useState<string | null>(null);
  const [driveFiles, setDriveFiles] = useState<DriveFileItem[]>([]);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: "success" | "info" | "error" } | null>(null);

  // Initialize Auth state
  useEffect(() => {
    initAuth(
      (currentUser, accessToken) => {
        setUser(currentUser);
        setToken(accessToken);
        fetchDriveDetails(accessToken);
      },
      () => {
        setUser(null);
        setToken(null);
      }
    );
  }, []);

  const showStatus = (text: string, type: "success" | "info" | "error" = "info") => {
    setStatusMessage({ text, type });
    setTimeout(() => {
      setStatusMessage(null);
    }, 6000);
  };

  const handleSignIn = async () => {
    setIsLoading(true);
    try {
      const result = await googleSignIn();
      if (result) {
        setUser(result.user);
        setToken(result.accessToken);
        showStatus(`Conectado ao Drive de ${result.user.displayName}!`, "success");
        await fetchDriveDetails(result.accessToken);
      }
    } catch (e: any) {
      console.error(e);
      showStatus("Falha na autenticação Google ou permissão de arquivos recusada.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = async () => {
    if (confirm("Deseja realmente desconectar de sua Conta Google?")) {
      try {
        await logoutGoogle();
        setUser(null);
        setToken(null);
        setFolderId(null);
        setDriveFiles([]);
        showStatus("Desconectado de sua Conta Google com sucesso.", "info");
      } catch (e) {
        console.error(e);
      }
    }
  };

  const fetchDriveDetails = async (accessToken: string) => {
    setIsLoading(true);
    try {
      // Find or Create "LIVRO VIVO" folder in current user's Google Drive
      const lid = await getOrCreateFolder(accessToken, "LIVRO VIVO");
      setFolderId(lid);
      // List contents in "LIVRO VIVO"
      const files = await listFolderFiles(accessToken, lid);
      setDriveFiles(files);
    } catch (e: any) {
      console.error(e);
      showStatus("Erro ao acessar a pasta do Google Drive. Tente reconectar.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  // Perform full database JSON backup to GDrive
  const handleFullBackup = async () => {
    if (!token || !folderId) return;
    setIsSyncing(true);
    try {
      const backupData = {
        backedUpAt: new Date().toISOString(),
        books,
        notes,
        projects
      };

      const backupFileName = `Backup_LivroVivo_${new Date().toISOString().split("T")[0]}.json`;
      await uploadFileToFolder(
        token,
        folderId,
        backupFileName,
        JSON.stringify(backupData, null, 2),
        "application/json"
      );

      showStatus("Backup completo salvo com sucesso na sua pasta Google Drive 'LIVRO VIVO'!", "success");
      await fetchDriveDetails(token);
    } catch (e: any) {
      console.error(e);
      showStatus("Falha ao salvar backup no Google Drive.", "error");
    } finally {
      setIsSyncing(false);
    }
  };

  // Backup individual project compiled text as markdown file to GDrive
  const handleBackupProject = async (proj: Project) => {
    if (!token || !folderId) return;
    setIsSyncing(true);
    try {
      const fileName = `${proj.title.replace(/[^a-z0-9]/gi, "_").toLowerCase()}_manuscrito.md`;
      const markdownContent = 
        `# ${proj.title}\n` +
        `**Tipo de Projeto:** ${proj.type}\n` +
        `**Data de Criação:** ${proj.dateCreated}\n` +
        `**Objetivo/Expectativa:** ${proj.targetExpectations || ""}\n\n` +
        `## Texto Compilado do Manuscrito\n\n` +
        `${proj.compiledText || "Este manuscrito ainda não está compilado."}`;

      await uploadFileToFolder(token, folderId, fileName, markdownContent, "text/markdown");
      showStatus(`Manuscrito '${proj.title}' salvo com sucesso em seu Google Drive!`, "success");
      await fetchDriveDetails(token);
    } catch (e) {
      console.error(e);
      showStatus("Erro ao exportar projeto.", "error");
    } finally {
      setIsSyncing(false);
    }
  };

  // Trash a file from GDrive
  const handleDeleteFile = async (fileId: string, fileName: string) => {
    if (!token) return;
    if (confirm(`Deseja realmente remover o arquivo '${fileName}' do seu Google Drive?`)) {
      try {
        await deleteDriveFile(token, fileId);
        showStatus("Arquivo removido do Google Drive.", "success");
        await fetchDriveDetails(token);
      } catch (e) {
        console.error(e);
        showStatus("Não foi possível excluir o arquivo.", "error");
      }
    }
  };

  return (
    <div className="space-y-6 animate-fade-in text-left">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-neutral-200 pb-4">
        <div>
          <h2 className="serif-title text-2xl font-bold text-neutral-900">Integração Google Drive</h2>
          <p className="text-xs text-neutral-500">Crie e gerencie sua segunda memória 'LIVRO VIVO' perfeitamente com sua Conta Google.</p>
        </div>
        {user && (
          <button
            onClick={handleSignOut}
            className="text-xs text-rose-600 hover:text-rose-800 font-bold flex items-center gap-1 bg-rose-50 hover:bg-rose-100 border border-rose-300 px-3 py-1.5 rounded-lg cursor-pointer transition-colors"
          >
            <LogOut className="h-4 w-4" /> Desconectar {user.displayName?.split(" ")[0]}
          </button>
        )}
      </div>

      {statusMessage && (
        <div className={`p-4 rounded-xl border flex items-center gap-3 animate-fade-in ${
          statusMessage.type === "success" ? "bg-emerald-50 text-emerald-800 border-emerald-300" :
          statusMessage.type === "error" ? "bg-rose-50 text-rose-800 border-rose-300 animate-shake" :
          "bg-blue-50 text-blue-800 border-blue-300"
        }`}>
          {statusMessage.type === "success" ? <CheckCircle className="h-5 w-5 shrink-0 text-emerald-600" /> :
           statusMessage.type === "error" ? <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" /> :
           <Cloud className="h-5 w-5 shrink-0 text-blue-600" />}
          <span className="text-xs font-semibold leading-relaxed">{statusMessage.text}</span>
        </div>
      )}

      {!user ? (
        <div className="clay-card p-12 text-center bg-white border-2 border-dashed space-y-6">
          <div className="w-16 h-16 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto shadow-md">
            <Cloud className="h-8 w-8 animate-pulse" />
          </div>
          <div className="max-w-md mx-auto space-y-2">
            <h3 className="serif-title text-xl font-bold text-neutral-900">Salve seus Estudos de Leitura na Nuvem</h3>
            <p className="text-xs text-neutral-500 leading-relaxed text-justify">
              Todas as pessoas que se autenticarem com suas contas Google podem criar automaticamente uma pasta chamada 
              <strong className="text-neutral-800 font-semibold"> LIVRO VIVO</strong> dentro do seu próprio Google Drive. 
              Você poderá salvar backup total dos livros, notas, e exportar manuscritos em Markdown diretamente para ela de forma 100% privada e segura!
            </p>
          </div>

          <div className="flex justify-center">
            {/* Standard "Sign in with Google" visual button */}
            <button 
              onClick={handleSignIn}
              disabled={isLoading}
              className="px-6 py-3 border border-neutral-300 hover:border-neutral-400 bg-white hover:bg-neutral-50 shadow-sm rounded-xl flex items-center gap-3 transition-colors cursor-pointer"
            >
              <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="h-5 w-5 shrink-0">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
              </svg>
              <span className="text-xs font-bold text-neutral-800">Conectar Google Drive</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 space-y-6">
            {/* Connected User details card */}
            <div className="clay-card p-6 bg-white space-y-4">
              <div className="flex items-center gap-3">
                <img 
                  referrerPolicy="no-referrer"
                  src={user.photoURL || `https://api.dicebear.com/7.x/initials/svg?seed=${user.displayName}`} 
                  alt="User google profile" 
                  className="w-12 h-12 rounded-full border border-neutral-300"
                />
                <div className="leading-tight">
                  <h4 className="font-bold text-neutral-900 text-sm leading-tight">{user.displayName}</h4>
                  <span className="text-[10px] text-neutral-500 font-mono block mt-1 truncate max-w-[180px]">{user.email}</span>
                </div>
              </div>

              <div className="border-t border-neutral-100 pt-4 space-y-2 text-xs">
                <span className="text-[10px] uppercase font-mono tracking-wider font-extrabold text-neutral-400 block">Status da Pasta</span>
                <div className="p-3 bg-neutral-50 rounded-lg flex items-center justify-between border border-neutral-200">
                  <span className="font-semibold text-neutral-700">Pasta "LIVRO VIVO"</span>
                  {folderId ? (
                    <span className="bg-emerald-100 text-emerald-800 text-[10px] px-2 py-0.5 rounded font-mono font-bold">ATIVA</span>
                  ) : (
                    <span className="bg-amber-100 text-amber-800 text-[10px] px-2 py-0.5 rounded font-mono font-bold">GERANDO...</span>
                  )}
                </div>

                {folderId && (
                  <a 
                    href={`https://drive.google.com/drive/folders/${folderId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] font-bold text-amber-gold hover:underline flex items-center gap-1.5 pt-2"
                  >
                    <FolderOpen className="h-4 w-4 shrink-0 text-amber-500" /> Abrir no Google Drive oficial ↗
                  </a>
                )}
              </div>
            </div>

            {/* Quick Actions Panel */}
            <div className="clay-card p-6 bg-linear-to-b from-amber-50 to-amber-100/35 border border-yellow-200/80 space-y-4">
              <div className="flex items-center gap-1.5">
                <Sparkles className="h-5 w-5 text-amber-gold animate-pulse" />
                <h3 className="serif-title text-base font-bold text-neutral-900">Painel de Backups Rápidos</h3>
              </div>

              <p className="text-[11px] text-neutral-600 leading-relaxed text-justify">
                Execute snapshots instantâneos para preservar sua jornada integral de leitura, orações, resumos de capítulos e reflexões próprias socráticas na nuvem.
              </p>

              <div className="space-y-2 pt-2">
                <button
                  onClick={handleFullBackup}
                  disabled={isSyncing || isLoading}
                  className="w-full btn-vivid-accent text-xs py-2.5 rounded-lg font-bold flex items-center justify-center gap-2 cursor-pointer shadow-sm text-center"
                >
                  <RefreshCw className={`h-4 w-4 ${isSyncing ? "animate-spin" : ""}`} /> 
                  {isSyncing ? "Sincronizando..." : "Fazer Backup Completo (JSON)"}
                </button>
              </div>
            </div>
          </div>

          {/* Files List in GDrive & Projects Backup Panel */}
          <div className="lg:col-span-2 space-y-6">
            <div className="clay-card overflow-hidden bg-white border border-neutral-200">
              <div className="p-5 border-b border-neutral-100 bg-neutral-50/75 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <CloudLightning className="h-5 w-5 text-amber-gold" />
                  <h3 className="serif-title text-base font-bold text-neutral-900">Arquivos na Pasta 'LIVRO VIVO'</h3>
                </div>
                <button
                  onClick={() => token && fetchDriveDetails(token)}
                  disabled={isLoading}
                  className="p-1 px-2 hover:bg-neutral-150 rounded border border-neutral-200 text-xs flex items-center gap-1 transition-colors cursor-pointer text-neutral-600 font-bold"
                >
                  <RefreshCw className={`h-3 w-3 ${isLoading ? "animate-spin" : ""}`} /> Atualizar
                </button>
              </div>

              {isLoading ? (
                <div className="p-10 text-center text-xs text-neutral-400 font-mono animate-pulse">
                  Buscando conteúdos do Google Drive...
                </div>
              ) : driveFiles.length > 0 ? (
                <div className="divide-y divide-neutral-150">
                  {driveFiles.map((file) => (
                    <div key={file.id} className="p-4 flex items-center justify-between hover:bg-neutral-50/50 transition-colors">
                      <div className="flex items-start gap-3">
                        <div className="p-2.5 bg-neutral-100 text-neutral-600 rounded-lg shrink-0 border border-neutral-200 mt-0.5">
                          <FileText className="h-4 w-4" />
                        </div>
                        <div className="space-y-0.5 max-w-sm sm:max-w-md">
                          <span className="text-xs font-bold text-neutral-800 block truncate">{file.name}</span>
                          <span className="text-[9px] text-neutral-400 font-mono font-semibold block">
                            CRIADO {file.createdTime ? new Date(file.createdTime).toLocaleString() : "?"}
                            {file.size ? ` • ${Math.round(Number(file.size) / 1024)} KB` : ""}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        {file.webViewLink && (
                          <a
                            href={file.webViewLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[10px] font-bold text-amber-gold hover:underline border border-neutral-300 bg-white hover:bg-neutral-50 px-2.5 py-1 rounded"
                          >
                            Visualizar ↗
                          </a>
                        )}
                        <button
                          onClick={() => handleDeleteFile(file.id, file.name)}
                          className="p-1.5 hover:bg-rose-50 rounded text-neutral-400 hover:text-rose-600 border border-transparent hover:border-rose-250 transition-all cursor-pointer"
                          title="Remover do Google Drive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-10 text-center text-xs text-neutral-400 space-y-1 bg-white">
                  <p className="font-semibold text-neutral-650">Nenhum arquivo na pasta 'LIVRO VIVO' ainda.</p>
                  <p className="text-[11px] text-neutral-500">Faça o backup completo JSON ou exporte um de seus manuscritos do Modo Projeto abaixo!</p>
                </div>
              )}
            </div>

            {/* Export active compiled projects to drive */}
            <div className="clay-card p-5 bg-white space-y-4">
              <div className="flex items-center gap-1.5 border-b border-neutral-100 pb-2">
                <Layers className="h-5 w-5 text-emerald-600" />
                <h3 className="serif-title text-base font-bold text-neutral-900">Manuscritos de Projetos (Salvar no Drive)</h3>
              </div>

              {projects.length > 0 ? (
                <div className="space-y-3.5">
                  {projects.map((proj) => (
                    <div key={proj.id} className="p-4 bg-neutral-50 border border-neutral-200/70 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <span className="bg-emerald-100 text-emerald-800 text-[9px] font-mono px-2 py-0.5 rounded font-extrabold uppercase">
                          {proj.type}
                        </span>
                        <h4 className="text-xs font-bold text-neutral-850">{proj.title}</h4>
                        <p className="text-[10px] text-neutral-500">Criação: {proj.dateCreated}</p>
                      </div>

                      <button
                        onClick={() => handleBackupProject(proj)}
                        disabled={isSyncing}
                        className="btn-vivid-outline text-[11px] font-extrabold px-3 py-1.5 rounded-lg flex items-center justify-center gap-1 cursor-pointer transition-colors bg-white hover:bg-neutral-100"
                      >
                        <Download className="h-3.5 w-3.5" /> Salvar .md no Drive
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-neutral-400 text-center py-4 italic">Nenhum projeto ou manuscrito criado ainda.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
