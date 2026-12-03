---
title: "Clasificador de prendas con una MLP"
summary: "Caso de estudio de Deep Learning: una red neuronal densa procesa imágenes pequeñas para explorar cuánto puede resolver antes de necesitar una arquitectura especializada."
category: "machine-learning"
featured: false
status: "wip"
technologies:
  - "Python"
  - "PyTorch"
  - "Deep Learning"
  - "Clasificación de imágenes"
  - "Preprocesamiento"
  - "Inferencia como servicio"
liveUrl: "https://portafolio-web-hazel-five.vercel.app/class-images-clothes"
demoUrl: "/class-images-clothes"
revealCode: false
coverImage: "/projects/class-images-clothes/red-neuronal-fashionmnist.svg"
coverAlt: "Esquema conceptual de una red neuronal densa clasificando prendas de Fashion-MNIST"
gallery:
  - src: "/projects/class-images-clothes/red-neuronal-fashionmnist.svg"
    alt: "Flujo conceptual de una imagen a través de una red neuronal densa"
    caption: "Una imagen se prepara, se transforma y llega a una predicción entre diez clases conocidas."
keywords:
  - "mlp image classification"
  - "fashion mnist"
  - "deep learning"
  - "computer vision"
  - "neural networks"
publishedDate: 2026-12-03
---

## Qué explora

Este proyecto parte de una pregunta sencilla: **¿puede una red neuronal densa clasificar imágenes?** La respuesta es sí, cuando la tarea está acotada y las entradas son consistentes. El valor del experimento está en observar qué resuelve y qué deja fuera.

## El flujo del proyecto

- **Preprocesamiento:** las imágenes se convierten a un formato compacto y consistente antes de entrar al modelo.
- **Entrenamiento:** la red aprende a asociar patrones de los ejemplos con un conjunto cerrado de prendas.
- **Inferencia:** una interfaz envía una imagen al servicio y muestra la clase estimada.
- **Evaluación:** se revisa el comportamiento con ejemplos conocidos y se documentan sus límites.

## Lo que aprendí

Una MLP puede ser una excelente herramienta para entender los fundamentos de la clasificación visual: cómo una imagen se convierte en datos, cómo se ajusta un modelo y cómo una predicción llega a una interfaz. También muestra por qué la estructura espacial importa: una red densa no tiene una noción natural de posición, escala o contexto.

## Limitaciones conocidas

El modelo siempre devuelve una de las clases que conoce, incluso si la imagen está fuera de distribución. Además, los cambios de posición, tamaño o composición pueden afectar la predicción. Estas limitaciones no son un accidente del proyecto: son la razón didáctica para llevar la MLP hasta su frontera y usarla como punto de comparación frente a una CNN.

## Estado actual

Una demo web lista para ser usada por clientes y ver el funcionamiento de una MLP para clasificar imagenes
