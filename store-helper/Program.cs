// Pregunta a Microsoft Store si esta instalación es de prueba.
using Windows.Services.Store;

var licencia = await StoreContext.GetDefault().GetAppLicenseAsync();
Console.Write(licencia.IsTrial ? "prueba" : "completa");
