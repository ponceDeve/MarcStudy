// Ayudante de Microsoft Store.
//   sin argumentos      -> escribe "completa" o "prueba"
//   suscribir <ventana> -> abre la compra mensual y escribe "comprado", "cancelado" o "error"
using Windows.Services.Store;

const string Suscripcion = "9NV68HQ3MTF0"; // complemento marcstudy_mensual

var tienda = StoreContext.GetDefault();

if (args.Length == 2 && args[0] == "suscribir")
{
    // Una app de escritorio debe decir sobre qué ventana se muestra la compra.
    WinRT.Interop.InitializeWithWindow.Initialize(tienda, (nint)long.Parse(args[1]));
    var compra = await tienda.RequestPurchaseAsync(Suscripcion);
    Console.Write(compra.Status switch
    {
        StorePurchaseStatus.Succeeded or StorePurchaseStatus.AlreadyPurchased => "comprado",
        StorePurchaseStatus.NotPurchased => "cancelado",
        _ => "error",
    });
    return;
}

// Completa: quien compró la app (pago único) o tiene la suscripción activa.
var licencia = await tienda.GetAppLicenseAsync();
var suscrito = licencia.AddOnLicenses.Values.Any(
    c => c.SkuStoreId.StartsWith(Suscripcion) && c.IsActive);
Console.Write(licencia.IsTrial && !suscrito ? "prueba" : "completa");
