"""A task view within the existing private Aider URL, not a second public service."""
from runner import TASK_RE, TICKET_RE, RunnerError, run_once, run_bridge, GZT_ORIGIN
import threading

def render_if_task(st):
    task=st.query_params.get("gzt_task")
    ticket=st.query_params.get("gzt_ticket")
    if not task and not ticket:
        return False
    st.title("云电脑 · 工作任务")
    if not isinstance(task,str) or not TASK_RE.fullmatch(task) or not isinstance(ticket,str) or not TICKET_RE.fullmatch(ticket):
        st.error("任务链接无效，请返回工作台重新获取。")
        st.link_button("返回工作台",GZT_ORIGIN)
        return True
    st.caption("公开仓库 · 检查或生成修改 · 提交须在工作台确认")
    state_key="gzt_result_"+task
    if st.button("确认运行并连接工作台",type="primary",disabled=state_key in st.session_state):
        try:
            with st.spinner("正在处理公开仓库任务…"):
                def activate(bridge):
                    threading.Thread(target=run_bridge,args=(task,bridge),daemon=True).start()
                    st.session_state[state_key+"_connected"]=True
                st.session_state[state_key]=run_once(task,ticket,on_bridge=activate)
        except RunnerError as e:
            st.error(str(e))
    if state_key in st.session_state:
        value=st.session_state[state_key]
        if value["state"]=="completed": st.success("实际结果已回传工作台")
        else: st.warning("执行未完成，失败原因已回传工作台")
        st.text(value["result"])
    if st.session_state.get(state_key+"_connected"):
        st.info("本次工作连接已启动。返回 GZT 发新任务即可，闲置约2分钟或最长10分钟自动结束。")
    st.link_button("返回 GZT 工作台",GZT_ORIGIN)
    return True
