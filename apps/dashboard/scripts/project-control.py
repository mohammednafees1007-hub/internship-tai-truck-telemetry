"""Small responsive Project On / Project Off desktop window."""
import os,sys,threading,queue,json,hashlib
import tkinter as tk
from tkinter import ttk
from tkinter.scrolledtext import ScrolledText
from pathlib import Path
from project_actions import start_project,stop_project,snapshot,ROOT

BG='#0c1424';PANEL='#152238';TEXT='#eef4ff';MUTED='#9dadc4'

class Controller:
    def __init__(self,root,starter=start_project,stopper=stop_project,reader=snapshot):
        self.root=root;self.starter=starter;self.stopper=stopper;self.reader=reader
        self.events=queue.Queue();self.busy=False;self.polling=False;self.pending_off=False
        root.title('Nafees Truck Tracking');root.geometry('750x650');root.minsize(680,580);root.configure(bg=BG)
        tk.Label(root,text='TRUCK TRACKING',font=('Segoe UI',20,'bold'),bg=BG,fg=TEXT).pack(anchor='w',padx=24,pady=(22,3))
        tk.Label(root,text='Laptop dashboard + Raspberry Pi project control',font=('Segoe UI',10),bg=BG,fg=MUTED).pack(anchor='w',padx=25)
        self.status=tk.StringVar(value='Ready. Power the Pi and connect the hardware before starting.')
        tk.Label(root,textvariable=self.status,font=('Segoe UI',11,'bold'),wraplength=690,justify='left',bg=BG,fg=TEXT).pack(fill='x',padx=24,pady=(18,12))
        buttons=tk.Frame(root,bg=BG);buttons.pack(fill='x',padx=24)
        self.on=tk.Button(buttons,text='Project On',command=self.turn_on,font=('Segoe UI',14,'bold'),bg='#20b786',fg='#071d18',activebackground='#3cd6a2',relief='flat',height=2,cursor='hand2')
        self.off=tk.Button(buttons,text='Project Off',command=self.turn_off,font=('Segoe UI',14,'bold'),bg='#ed6772',fg='#2c0b13',activebackground='#fb8590',relief='flat',height=2,cursor='hand2')
        self.on.pack(side='left',fill='x',expand=True,padx=(0,7));self.off.pack(side='left',fill='x',expand=True,padx=(7,0))
        self.progress=ttk.Progressbar(root,mode='indeterminate');self.progress.pack(fill='x',padx=24,pady=(12,10))
        hostbox=tk.Frame(root,bg=BG);hostbox.pack(fill='x',padx=24)
        tk.Label(hostbox,text='Pi address',bg=BG,fg=MUTED,font=('Segoe UI',10)).pack(side='left')
        self.host=tk.StringVar(value='nafees.local')
        self.host_entry=tk.Entry(hostbox,textvariable=self.host,bg=PANEL,fg=TEXT,insertbackground=TEXT,relief='flat',font=('Segoe UI',10));self.host_entry.pack(side='left',padx=12,ipady=5,fill='x',expand=True)
        frame=tk.Frame(root,bg=BG);frame.pack(fill='x',padx=20,pady=10);self.labels={}
        for i,(key,title) in enumerate([('dashboard','Dashboard'),('pi','Pi link'),('imu','IMU'),('ultrasonic','Ultrasonic'),('rfid','RFID'),('camera','Camera'),('gps','Phone GPS')]):
            cell=tk.Frame(frame,bg=PANEL,padx=10,pady=8);cell.grid(row=i//4,column=i%4,sticky='nsew',padx=4,pady=4);frame.columnconfigure(i%4,weight=1)
            tk.Label(cell,text=title,bg=PANEL,fg=MUTED,font=('Segoe UI',9)).pack(anchor='w')
            label=tk.Label(cell,text='Checking...',bg=PANEL,fg=TEXT,font=('Segoe UI',10,'bold'));label.pack(anchor='w');self.labels[key]=label
        self.log=ScrolledText(root,height=9,bg='#08101e',fg='#b9cde8',insertbackground=TEXT,font=('Consolas',9),relief='flat',state='disabled',wrap='word');self.log.pack(fill='both',expand=True,padx=24,pady=(0,10))
        tk.Label(root,text='On opens the dashboard + pairing page. GPS requires Start on the phone.\nOff powers down the Pi and closes this project. It does not turn off the laptop.',bg=BG,fg=MUTED,font=('Segoe UI',9),justify='left').pack(anchor='w',padx=24,pady=(0,18))
        root.protocol('WM_DELETE_WINDOW',self.close_window);root.after(100,self.drain);root.after(300,self.refresh)
    def emit(self,text):self.events.put(('log',text))
    def begin(self,kind):
        self.busy=True;self.on.configure(state='disabled');self.host_entry.configure(state='disabled');self.progress.start(12)
        self.off.configure(state='disabled' if kind=='off' else 'normal')
        self.status.set('Starting project and checking connections...' if kind=='on' else 'Stopping project and safely shutting down the Pi...')
        host=self.host.get().strip() or 'nafees.local'
        def work():
            try:
                result=self.starter(self.emit,host) if kind=='on' else self.stopper(self.emit,host)
                self.events.put(('done',(kind,result)))
            except Exception as exc:self.events.put(('failed',(kind,str(exc))))
        threading.Thread(target=work,daemon=True).start()
    def turn_on(self):
        if not self.busy:self.begin('on')
    def turn_off(self):
        if self.busy:
            self.pending_off=True;self.off.configure(state='disabled');self.status.set('Project Off queued. Finishing the current startup check before shutdown.');return
        self.begin('off')
    def show_state(self,state):
        for key,label in self.labels.items():
            value=state.get(key,'Unknown');display={'no_face':'Running / no face','stale':'Needs fresh GPS' if key=='gps' else 'Stale','ok':'Connected','connected':'Connected','disconnected':'Disconnected','unavailable':'Unavailable'}.get(value,value)
            color='#54ddb1' if value in {'Running','connected','ok'} else '#efc475'
            label.configure(text=display,fg=color)
    def drain(self):
        try:
            while True:
                kind,value=self.events.get_nowait()
                if kind=='log':
                    self.log.configure(state='normal');self.log.insert('end',value+'\n');self.log.see('end')
                    if int(self.log.index('end-1c').split('.')[0])>350:self.log.delete('1.0','80.0')
                    self.log.configure(state='disabled')
                elif kind=='snapshot':self.polling=False;self.show_state(value)
                elif kind in {'done','failed'}:
                    action,result=value;self.busy=False;self.progress.stop();self.on.configure(state='normal');self.off.configure(state='normal');self.host_entry.configure(state='normal')
                    if kind=='failed':self.status.set('Needs attention: '+result);self.emit(result)
                    elif action=='off':
                        self.status.set('Project off. Pi shutdown confirmed. Closing...');self.root.after(1800,self.root.destroy);return
                    else:
                        self.show_state(result)
                        healthy=all(result.get(k) in {'connected','ok'} for k in ['pi','imu','ultrasonic','rfid'])
                        self.status.set('Project running. Check the phone GPS and camera states below.' if healthy else 'Project running with missing inputs. Check the sensor states below.')
                    if self.pending_off:self.pending_off=False;self.begin('off')
        except queue.Empty:pass
        self.root.after(100,self.drain)
    def refresh(self):
        if not self.busy and not self.polling:
            self.polling=True
            def read():
                try:state=self.reader()
                except Exception:state={'dashboard':'Check failed'}
                self.events.put(('snapshot',state))
            threading.Thread(target=read,daemon=True).start()
        self.root.after(6000,self.refresh)
    def close_window(self):
        if self.busy:self.status.set('A project operation is in progress. Use Project Off to queue a safe shutdown.')
        else:self.root.destroy()

def main():
    if os.name=='nt':
        import ctypes
        mutex=ctypes.windll.kernel32.CreateMutexW(None,False,'Local\\NafeesTruckControl'+hashlib.sha256(str(ROOT).encode()).hexdigest()[:12])
        if ctypes.windll.kernel32.GetLastError()==183:
            ctypes.windll.user32.MessageBoxW(0,'Truck Tracking control is already open.','Truck Tracking',0);return
    root=tk.Tk();Controller(root);root.mainloop()

if __name__=='__main__':
    try:main()
    except Exception as exc:
        import traceback
        (ROOT/'.private').mkdir(exist_ok=True)
        (ROOT/'.private/controller-error.log').write_text(traceback.format_exc(),encoding='utf-8')
        try:
            from tkinter import messagebox
            messagebox.showerror('Truck Tracking',str(exc)+'\nSee .private/controller-error.log.')
        except Exception:pass
