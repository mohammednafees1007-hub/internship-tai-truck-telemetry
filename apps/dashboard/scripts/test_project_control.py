"""Lifecycle safety tests; never stop real services or power off hardware."""
import importlib.util,unittest,time,os,sys
from types import SimpleNamespace
import project_actions as actions

class Reply:
    def __init__(self,text='',code=0):self.text=text;self.channel=SimpleNamespace(recv_exit_status=lambda:code)
    def read(self):return self.text.encode()

class FakePi:
    def __init__(self,replies):self.replies=iter(replies);self.commands=[];self.closed=False
    def get_transport(self):return SimpleNamespace(getpeername=lambda:('192.0.2.10',22))
    def exec_command(self,command,**kwargs):
        self.commands.append(command);text,code=next(self.replies);return None,Reply(text,code),Reply()
    def close(self):self.closed=True

class LifecycleTests(unittest.TestCase):
    def test_power_off_requires_permission_and_stopped_units_then_offline(self):
        pi=FakePi([('',0),('inactive\ninactive\ninactive\ninactive\n',0),('',0)])
        probes=iter([True,False])
        self.assertTrue(actions.power_off_pi(lambda s:None,connector=lambda host:pi,probe=lambda host:next(probes),pause=lambda n:None))
        self.assertEqual(pi.commands[-1],'sudo -n /sbin/shutdown -h now');self.assertTrue(pi.closed)
    def test_permission_failure_does_not_stop_or_power_off_pi(self):
        pi=FakePi([('',1)])
        with self.assertRaisesRegex(RuntimeError,'permission'):actions.power_off_pi(lambda s:None,connector=lambda host:pi)
        self.assertEqual(len(pi.commands),1);self.assertTrue(pi.closed)
    def test_active_unit_prevents_power_off(self):
        pi=FakePi([('',0),('inactive\nactive\ninactive\ninactive',0)])
        with self.assertRaisesRegex(RuntimeError,'did not stop'):actions.power_off_pi(lambda s:None,connector=lambda host:pi)
        self.assertEqual(len(pi.commands),2)
    def test_offline_confirmation_timeout_is_not_success(self):
        pi=FakePi([('',0),('inactive\n'*4,0),('',0)])
        with self.assertRaisesRegex(RuntimeError,'still reachable'):actions.power_off_pi(lambda s:None,connector=lambda host:pi,probe=lambda host:True,pause=lambda n:None)
    def test_local_cleanup_runs_even_if_pi_unreachable(self):
        called=[]
        def fail(*args):raise RuntimeError('Pi unreachable')
        with self.assertRaisesRegex(RuntimeError,'Pi unreachable'):
            actions.stop_project(lambda s:None,pi_off=fail,local_stop=lambda emit:called.append('local'),browser_close=lambda emit:called.append('browser'))
        self.assertEqual(called,['local','browser'])
    @unittest.skipIf(sys.platform!='win32' and not os.environ.get('DISPLAY'),'Tk window needs a display')
    def test_gui_buttons_worker_and_failed_off_remain_open(self):
        import tkinter as tk
        spec=importlib.util.spec_from_file_location('control',actions.ROOT/'scripts/project-control.py');module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
        root=tk.Tk();root.withdraw();called=[]
        def start(emit,host):called.append('on');return {'dashboard':'Running','pi':'connected','imu':'connected','ultrasonic':'connected','rfid':'ok','camera':'no_face','gps':'stale'}
        def stop(emit,host):called.append('off');raise RuntimeError('Pi unreachable')
        app=module.Controller(root,starter=start,stopper=stop,reader=lambda:{'dashboard':'Running'})
        def settle():
            deadline=time.monotonic()+3
            while app.busy and time.monotonic()<deadline:root.update();time.sleep(.02)
            self.assertFalse(app.busy)
        try:
            app.on.invoke();settle();self.assertIn('running',app.status.get())
            app.off.invoke();settle();self.assertIn('Needs attention',app.status.get());self.assertTrue(root.winfo_exists());self.assertEqual(called,['on','off'])
        finally:root.destroy()

if __name__=='__main__':unittest.main(verbosity=2)
