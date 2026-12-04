package com.lovemyfreetime.billiardstrainer;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import com.google.android.gms.common.ConnectionResult;
import com.google.android.gms.common.GoogleApiAvailability;
import com.google.android.gms.nearby.Nearby;
import com.google.android.gms.nearby.connection.AdvertisingOptions;
import com.google.android.gms.nearby.connection.ConnectionInfo;
import com.google.android.gms.nearby.connection.ConnectionLifecycleCallback;
import com.google.android.gms.nearby.connection.ConnectionResolution;
import com.google.android.gms.nearby.connection.ConnectionsClient;
import com.google.android.gms.nearby.connection.DiscoveredEndpointInfo;
import com.google.android.gms.nearby.connection.DiscoveryOptions;
import com.google.android.gms.nearby.connection.EndpointDiscoveryCallback;
import com.google.android.gms.nearby.connection.Payload;
import com.google.android.gms.nearby.connection.PayloadCallback;
import com.google.android.gms.nearby.connection.PayloadTransferUpdate;
import com.google.android.gms.nearby.connection.Strategy;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;

/** Android-only encrypted-frame transport. The browser journal still owns seats and rules. */
final class CuePlayNearby {
    static final int PERMISSIONS = 4291;
    static final int FRAME = 56000, FRAG = 20000;
    interface Events { void emit(String room, String type, String value); }
    private final Activity activity;
    private final Events events;
    private final Handler loop = new Handler(Looper.getMainLooper());
    private final Set<String> endpoints = new HashSet<>(), requests = new HashSet<>();
    private final Map<String,String[]> incoming = new LinkedHashMap<>();
    private ConnectionsClient client;
    private String room;
    private boolean host, listening, receiving, waitingPermission;
    private int gen;
    private Runnable release;

    CuePlayNearby(Activity activity, Events events) {this.activity=activity;this.events=events;}
    boolean supported(){return GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(activity)==ConnectionResult.SUCCESS;}
    private void tell(String type,String value){if(room!=null)events.emit(room,type,value);}
    private boolean same(int generation){return generation==gen&&room!=null&&!activity.isFinishing();}
    private String service(){return "com.lovemyfreetime.billiardstrainer.cueplay."+room;}
    private String[] permissions(){
        if(Build.VERSION.SDK_INT>=33)return new String[]{Manifest.permission.BLUETOOTH_CONNECT,Manifest.permission.BLUETOOTH_SCAN,Manifest.permission.BLUETOOTH_ADVERTISE,Manifest.permission.NEARBY_WIFI_DEVICES};
        if(Build.VERSION.SDK_INT>=31)return new String[]{Manifest.permission.BLUETOOTH_CONNECT,Manifest.permission.BLUETOOTH_SCAN,Manifest.permission.BLUETOOTH_ADVERTISE,Manifest.permission.ACCESS_FINE_LOCATION};
        return new String[]{Manifest.permission.ACCESS_FINE_LOCATION};
    }
    void begin(String id,boolean owner){
        if(release!=null){loop.removeCallbacks(release);release=null;}
        if(!id.equals(room)||owner!=host){close();room=id;host=owner;}
        if(!supported()){tell("error","Nearby play needs Google Play services.");return;}
        ArrayList<String> missing=new ArrayList<>();
        for(String p:permissions())if(activity.checkSelfPermission(p)!=PackageManager.PERMISSION_GRANTED)missing.add(p);
        if(!missing.isEmpty()){
            if(!waitingPermission){waitingPermission=true;activity.requestPermissions(missing.toArray(new String[0]),PERMISSIONS);}
            return;
        }
        if(client==null)client=Nearby.getConnectionsClient(activity);
        if(host&&listening||!host&&!endpoints.isEmpty()){tell("ready","");return;}
        if(host)advertise();else discover();
    }
    void permissionsReturned(){
        waitingPermission=false;
        if(room==null)return;
        for(String p:permissions())if(activity.checkSelfPermission(p)!=PackageManager.PERMISSION_GRANTED){tell("error","Allow nearby devices to use Wi-Fi or Bluetooth invites.");return;}
        begin(room,host);
    }
    private void advertise(){
        listening=true;final int g=gen;
        client.startAdvertising("Billiards Trainer",service(),lifecycle(g),new AdvertisingOptions.Builder().setStrategy(Strategy.P2P_STAR).build())
          .addOnSuccessListener(v->{if(same(g))tell("ready","");})
          .addOnFailureListener(e->{if(same(g)){listening=false;tell("error","Could not host nearby. Turn on Bluetooth and Wi-Fi and retry.");}});
    }
    private void discover(){
        if(receiving)return;
        receiving=true;final int g=gen;
        client.startDiscovery(service(),new EndpointDiscoveryCallback(){
            @Override public void onEndpointFound(String id,DiscoveredEndpointInfo info){
                if(!same(g)||!endpoints.isEmpty()||!requests.isEmpty()||!requests.add(id))return;
                client.requestConnection("Billiards Trainer",id,lifecycle(g)).addOnFailureListener(e->{if(same(g))requests.remove(id);});
            }
            @Override public void onEndpointLost(String id){if(same(g))requests.remove(id);}
        },new DiscoveryOptions.Builder().setStrategy(Strategy.P2P_STAR).build())
          .addOnFailureListener(e->{if(same(g)){receiving=false;tell("error","Could not find the nearby host. Turn on Bluetooth and Wi-Fi and retry.");}});
    }
    private ConnectionLifecycleCallback lifecycle(final int g){
        return new ConnectionLifecycleCallback(){
            @Override public void onConnectionInitiated(String id,ConnectionInfo info){
                if(!same(g))return;
                AlertDialog confirm=new AlertDialog.Builder(activity).setTitle("Join nearby Cue Play")
                  .setMessage("Confirm this code matches on both devices: "+info.getAuthenticationDigits())
                  .setNegativeButton("Cancel",(d,w)->client.rejectConnection(id))
                  .setPositiveButton("Codes match",(d,w)->{if(same(g))client.acceptConnection(id,payload(g));})
                  .setOnCancelListener(d->{if(same(g))client.rejectConnection(id);}).create();
                confirm.show();
            }
            @Override public void onConnectionResult(String id,ConnectionResolution result){
                if(!same(g))return;
                requests.remove(id);
                if(!result.getStatus().isSuccess()){if(!host)tell("error","The nearby code was declined or the host moved out of range.");return;}
                endpoints.add(id);
                if(!host){client.stopDiscovery();receiving=false;}
                tell("ready","");
            }
            @Override public void onDisconnected(String id){
                if(!same(g))return;
                endpoints.remove(id);requests.remove(id);
                incoming.keySet().removeIf(k->k.startsWith(id+":"));
                if(!host){tell("down","");loop.postDelayed(()->{if(same(g)&&endpoints.isEmpty())discover();},1000);}
            }
        };
    }
    private PayloadCallback payload(final int g){
        return new PayloadCallback(){
            @Override public void onPayloadReceived(String id,Payload p){
                if(!same(g)||!endpoints.contains(id)||p.getType()!=Payload.Type.BYTES||p.asBytes()==null)return;
                String frag=new String(p.asBytes(),StandardCharsets.US_ASCII);
                String[] h=frag.split(":",4);
                if(h.length!=4||!h[0].matches("[zp][A-Za-z0-9_-]{16}")||!h[1].matches("[0-2]")||!h[2].matches("[1-3]")||h[3].length()>FRAG)return;
                int index=Integer.parseInt(h[1]),total=Integer.parseInt(h[2]);if(index>=total)return;
                if(incoming.size()>=48)incoming.remove(incoming.keySet().iterator().next());
                String key=id+":"+h[0];
                String[] fragments=incoming.computeIfAbsent(key,k->new String[total]);if(fragments.length!=total)return;
                fragments[index]=h[3];
                for(String f:fragments)if(f==null)return;
                incoming.remove(key);
                String wire=String.join("",fragments);
                if(!validFrame(wire))return;
                tell("frame",wire);
                if(host)send(room,wire,id);
            }
            @Override public void onPayloadTransferUpdate(String id,PayloadTransferUpdate info){}
        };
    }
    static boolean validFrame(String wire){return wire!=null&&wire.length()<=FRAME&&wire.matches("[zp][A-Za-z0-9_-]{16}\\.[A-Za-z0-9_-]+");}
    void send(String id,String wire,String except){
        if(!id.equals(room)||client==null||!validFrame(wire))return;
        ArrayList<String> players=new ArrayList<>(endpoints);players.remove(except);if(players.isEmpty())return;
        int total=(wire.length()+FRAG-1)/FRAG;
        for(int n=0;n<total;n++){
            String fragment=wire.substring(0,17)+":"+n+":"+total+":"+wire.substring(n*FRAG,Math.min(wire.length(),(n+1)*FRAG));
            client.sendPayload(players,Payload.fromBytes(fragment.getBytes(StandardCharsets.US_ASCII)));
        }
    }
    void release(String id){
        if(!id.equals(room))return;
        if(release!=null)loop.removeCallbacks(release);
        release=()->{if(id.equals(room))close();};loop.postDelayed(release,12000);
    }
    void close(){
        gen++;room=null;receiving=listening=false;
        if(release!=null){loop.removeCallbacks(release);release=null;}
        if(client!=null){client.stopAllEndpoints();client.stopAdvertising();client.stopDiscovery();client=null;}
        endpoints.clear();incoming.clear();requests.clear();
    }
}
