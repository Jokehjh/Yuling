// Loads the bridge library and passes the application Context into ndk-context once.
package top.izuna.yuling

import android.content.Context

class AndroidContext {
    companion object {
        init {
            System.loadLibrary("folia_bridge")
        }

        @JvmStatic
        external fun nativeInit(context: Context)
    }
}
