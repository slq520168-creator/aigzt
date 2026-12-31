"""Install in the owner's existing Aider 0.86.2 Codespace; never changes a project repo."""
import importlib.metadata
import importlib.util
import os
from pathlib import Path
import shutil
import sys
import shlex
if importlib.metadata.version("aider-chat")!="0.86.2":
    raise SystemExit("Aider 版本不兼容，未修改任何文件")
os.umask(0o077)
p=Path(importlib.util.find_spec("aider.gui").origin)
home=Path.home()
dest=home/".config/aider/gzt-codespaces";dest.mkdir(parents=True,exist_ok=True);dest.chmod(0o700)
backup=home/".config/aider/gui.original.py"
if not backup.exists(): shutil.copy2(p,backup)
s=backup.read_text()
needle='    GUI()\n\n\nif __name__ == "__main__":'
if s.count(needle)!=1: raise SystemExit("Aider 界面结构不匹配，未修改")
labels={'st.title("Aider")':'st.title("AI 工作台")','Say something':'输入你的任务…','How can I help you?':'有什么需要我检查的？','Add files to the chat':'选择需要分析的文件','Files to edit':'选择文件','Add a web page to the chat':'添加网页资料','Resend a recent chat message':'最近的对话','Choose a recent chat message':'选择历史消息','Clear chat history':'清空对话','This browser version of aider is experimental. Please share feedback in':'Aider 网页界面，反馈：','Recommended actions':'建议操作','Tokens and costs':'额度与消耗','Add the text content of a web page to the chat':'添加网页正文',"Cleared chat history. Now the LLM can't see anything before this line.":"对话记忆已清除，此行之前的消息不再发送给模型。","No web content found for":"未获取到网页内容："}
for old,new in labels.items(): s=s.replace(old,new)
announce='        lines = self.coder.get_announcements()'
assert s.count(announce)==1
s=s.replace(announce,announce+'\n        lines = [line.replace("Model:", "模型：").replace(" with ask edit format", "（只读分析）").replace("Git repo:", "仓库：").replace(" files", " 个文件").replace("Repo-map: disabled", "仓库索引：已关闭") for line in lines]')
s=s.replace('page_title="Aider"','page_title="AI 工作台"')
s=s.replace('            "Get Help": urls.website,','            "Get Help": None,').replace('            "Report a bug": "https://github.com/Aider-AI/aider/issues",','            "Report a bug": None,').replace('            "About": "# Aider\\nAI pair programming in your browser.",','            "About": None,')
css='<style>@media(max-width:768px){[data-testid="stAppViewContainer"]{min-height:100dvh}[data-testid="stBottom"]{position:fixed!important;bottom:0!important;left:0!important;right:0!important;width:100%!important;padding-bottom:env(safe-area-inset-bottom);z-index:1000;background:var(--background-color,#fff)}[data-testid="stBottomBlockContainer"]{max-width:100%!important;padding:8px 12px!important}[data-testid="stChatInput"] textarea{font-size:16px!important}[data-testid="stMainBlockContainer"]{padding-bottom:120px!important;padding-top:3rem!important}}</style>'
s=s.replace(needle,"    st.markdown("+repr(css)+", unsafe_allow_html=True)\n    sys.path.insert(0, "+repr(str(dest))+")\n    from streamlit_hook import render_if_task\n    if render_if_task(st):\n        return\n    GUI()\n\n\nif __name__ == \"__main__\":")
compile(s,str(p),"exec")
for f in ("runner.py","streamlit_hook.py"):
    src=Path(__file__).resolve().parent/f
    shutil.copy2(src,dest/f);(dest/f).chmod(0o600)
p.write_text(s)
wrapper=home/".local/bin/aider-web";wrapper.parent.mkdir(parents=True,exist_ok=True)
workspace=Path.cwd().resolve()
if not str(workspace).startswith('/workspaces/') or not (workspace/'.git').exists():
    raise SystemExit('请从已打开的 Codespaces 项目终端运行安装')
wrapper.write_text('''#!/bin/bash
set -e
cd '''+shlex.quote(str(workspace))+'''
export GEMINI_API_KEY=$(cat "$HOME/.config/aider/codespaces.key")
export STREAMLIT_SERVER_HEADLESS=true STREAMLIT_SERVER_ADDRESS=0.0.0.0 STREAMLIT_SERVER_PORT=8501 STREAMLIT_CLIENT_TOOLBAR_MODE=minimal
exec aider --browser --chat-mode ask --no-auto-commits --dry-run --map-tokens 0 --chat-history-file "$HOME/.config/aider/.aider.chat.history.md" --input-history-file "$HOME/.config/aider/.aider.input.history"
''')
wrapper.chmod(0o700)
print("中文界面与任务执行入口准备完成")
